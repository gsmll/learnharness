/**
 * Loading, cloning and dressing the humanoid GLB. One 1.8 m CC0 Quaternius body is cloned for both athletes; a
 * team-coloured shell is cut from the torso and upper-arm triangles of the same skinned mesh, so the rash guard
 * deforms with the body exactly and needs no extra rig. Loading is asynchronous and the GLTFLoader import is
 * dynamic, keeping three's loader out of the initial bundle.
 */
import * as THREE from "three";
import type { GLTFLoader as GLTFLoaderClass } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Side } from "../../sim/types.ts";

export interface FighterModel {
  scene: THREE.Object3D;
  bodyMesh: THREE.SkinnedMesh;
  skeleton: THREE.Skeleton;
  bones: Map<string, THREE.Bone>;
  /** Bind-pose bounds (model space). */
  bbox: THREE.Box3;
}

export interface Fighter {
  side: Side;
  /** Wrapper the retarget/physics writes its matrix into. */
  group: THREE.Group;
  model: FighterModel;
  shell: THREE.SkinnedMesh;
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
  dispose(): void;
}

let loaderPromise: Promise<{ GLTFLoader: typeof GLTFLoaderClass }> | null = null;

/** Load the packed GLB from the plugin's own asset directory. */
export async function loadFighterModel(url: string): Promise<FighterModel> {
  loaderPromise ??= import("three/examples/jsm/loaders/GLTFLoader.js");
  const { GLTFLoader } = await loaderPromise;
  const gltf = await new GLTFLoader().loadAsync(url);
  return prepareModel(gltf.scene);
}

/** Find the single skinned body mesh and record its skeleton and bind bounds. */
/** Release the shared body geometry, materials, textures and skeleton once, after both clones are disposed. */
export function disposeFighterModel(model: FighterModel): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  model.scene.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const list = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
    for (const material of list) {
      materials.add(material);
      for (const value of Object.values(material)) if ((value as THREE.Texture)?.isTexture) textures.add(value as THREE.Texture);
    }
    const skinned = o as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) skinned.skeleton.dispose();
  });
  model.skeleton.dispose();
  for (const texture of textures) texture.dispose();
  for (const material of materials) material.dispose();
  for (const geometry of geometries) geometry.dispose();
}

export function prepareModel(scene: THREE.Object3D): FighterModel {
  const bodyMesh = largestSkinnedMesh(scene);
  const skeleton = bodyMesh.skeleton;
  const bones = new Map<string, THREE.Bone>();
  scene.traverse(o => {
    if ((o as THREE.Bone).isBone) bones.set(o.name, o as THREE.Bone);
  });
  scene.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(scene);
  return { scene, bodyMesh, skeleton, bones, bbox };
}

const teamColors: Record<Side, number> = { you: 0x2f6fe4, them: 0xec6a1c };

/** The body is the biggest skinned mesh; the eyes and eyebrows are skinned too but tiny. */
function largestSkinnedMesh(scene: THREE.Object3D): THREE.SkinnedMesh {
  let best: THREE.SkinnedMesh | null = null;
  let bestCount = -1;
  scene.traverse(o => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh || !mesh.skeleton) return;
    const count = mesh.geometry.getAttribute("position")?.count ?? 0;
    if (count > bestCount) { best = mesh; bestCount = count; }
  });
  if (!best) throw new Error("Model has no skinned mesh");
  return best;
}

/** Clone the model for one athlete, tint its rash guard and collect everything that must be disposed. */
export function instantiateFighter(model: FighterModel, side: Side, opts: { tint?: THREE.ColorRepresentation } = {}): Fighter {
  const scene = cloneSkinned(model.scene);
  scene.updateMatrixWorld(true);
  const body = largestSkinnedMesh(scene);
  const bones = new Map<string, THREE.Bone>();
  scene.traverse(o => {
    if ((o as THREE.Bone).isBone) bones.set(o.name, o as THREE.Bone);
  });
  const shell = buildShell(body, opts.tint ?? teamColors[side]);
  const materials: THREE.Material[] = [shell.material as THREE.Material];
  const geometries: THREE.BufferGeometry[] = [shell.geometry];
  // Keep the underlying skin material matte; the source is a PBR skin with roughness.
  const prepareMaterial = (m: THREE.Material | THREE.Material[] | undefined) => {
    if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) {
      if ((mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        const std = mat as THREE.MeshStandardMaterial;
        std.roughness = Math.max(std.roughness, 0.55);
        std.metalness = 0;
        // Keep the body under the shirt shell when the skinned surfaces are nearly coincident.
        std.polygonOffset = true;
        std.polygonOffsetFactor = 2;
        std.polygonOffsetUnits = 2;
      }
    }
  };
  prepareMaterial(body.material);
  body.traverse(o => { if (o !== body) prepareMaterial((o as THREE.Mesh).material); });
  const group = new THREE.Group();
  group.name = `roll.${side}`;
  group.matrixAutoUpdate = false;
  group.add(scene);
  return {
    side,
    group,
    model: { scene, bodyMesh: body, skeleton: body.skeleton, bones, bbox: model.bbox.clone() },
    shell,
    materials,
    geometries,
    dispose() {
      shell.removeFromParent();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      // The body geometry/materials are shared with the base model and the other clone; the runtime disposes those.
      model.skeleton.dispose();
      group.removeFromParent();
    },
  };
}

// ---- the shirt shell -----------------------------------------------------------------------------------------

/** The body triangles that become a tight rash guard: torso plus short sleeves. Bind-pose model space. */
function inShirt(x: number, y: number, z: number): boolean {
  const torso = y >= 0.855 && y <= 1.552 && Math.abs(x) <= 0.355 && z > -0.21 && z < 0.21;
  const sleeve = y >= 1.335 && y <= 1.605 && Math.abs(x) >= 0.17 && Math.abs(x) <= 0.46 && Math.abs(z) <= 0.18;
  return torso || sleeve;
}

/**
 * Cut the shirt triangles out of the skinned body into a second skinned mesh, inflated along the normals by 6 mm.
 * Sharing the skeleton and the skin attributes means it deforms with the body without a second rig.
 */
export function buildShell(body: THREE.SkinnedMesh, color: THREE.ColorRepresentation): THREE.SkinnedMesh {
  const geometry = body.geometry;
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = geometry.getAttribute("uv");
  const skinIndex = geometry.getAttribute("skinIndex");
  const skinWeight = geometry.getAttribute("skinWeight");
  const index = geometry.getIndex();
  if (!position || !normal || !skinIndex || !skinWeight || !index) throw new Error("Skinned body lacks skin attributes");

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const v = new THREE.Vector3();
  let count = 0;

  const readVertex = (i: number): void => {
    v.fromBufferAttribute(position, i);
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
    const len = Math.hypot(nx, ny, nz) || 1;
    // Push along the surface normal *and* radially away from the torso axis. The radial term keeps the back and
    // shoulders outside the body even where the normal points inward on the game mesh.
    const radial = Math.hypot(v.x, v.z) || 1;
    positions.push(
      v.x + (nx / len) * 0.010 + (v.x / radial) * 0.008,
      v.y + (ny / len) * 0.010,
      v.z + (nz / len) * 0.010 + (v.z / radial) * 0.008,
    );
    normals.push(nx / len, ny / len, nz / len);
    if (uv) uvs.push(uv.getX(i), uv.getY(i));
    // The GLB has four influences per vertex.
    for (let k = 0; k < 4; k++) {
      skinIndices.push(skinIndex.getComponent(i, k));
      skinWeights.push(skinWeight.getComponent(i, k));
    }
  };

  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    // Include a triangle when its centroid is in the shirt region; this keeps boundary edges tidy.
    const cx = (position.getX(a) + position.getX(b) + position.getX(c)) / 3;
    const cy = (position.getY(a) + position.getY(b) + position.getY(c)) / 3;
    const cz = (position.getZ(a) + position.getZ(b) + position.getZ(c)) / 3;
    if (!inShirt(cx, cy, cz)) continue;
    for (const i of [a, b, c]) {
      readVertex(i);
      count++;
    }
    indices.push(count - 3, count - 2, count - 1);
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  if (uvs.length) out.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  out.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndices, 4));
  out.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeights, 4));
  out.setIndex(indices);
  out.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide });
  // Bias the shell toward the camera so a few millimetres of curved body (shoulder blades, pecs) cannot poke
  // through the cloth when both skinned surfaces deform.
  material.polygonOffset = true;
  material.polygonOffsetFactor = -2;
  material.polygonOffsetUnits = -4;
  const shell = new THREE.SkinnedMesh(out, material);
  shell.name = "rash-guard";
  shell.castShadow = true;
  shell.receiveShadow = false;
  shell.frustumCulled = false;
  shell.bind(body.skeleton, body.bindMatrix);
  shell.bindMode = body.bindMode;
  body.parent?.add(shell);
  return shell;
}

export { teamColors };
