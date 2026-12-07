/** One articulated figure: skeleton + simple tapered-limb meshes + materials. Owns and disposes its GPU resources. */
import * as THREE from "three";
import { DIMS, JOINT_NAMES, type JointName } from "../rpg/poses/rig.ts";
import { createSkeleton, type Skeleton } from "./skeleton.ts";

export type FigureId = "you" | "them";
export type PartJoint = JointName | "pelvis";

export interface PartInfo { figure: FigureId; joint: PartJoint }

interface PartSpec {
  joint: PartJoint;
  shape: "ellipsoid" | "tube";
  /** Ellipsoid: centre in joint frame and radii. Tube: from y0 to y1 on the joint's y axis, radii r0 → r1, x/z squash. */
  centre?: [number, number, number];
  radii?: [number, number, number];
  y0?: number; y1?: number; r0?: number; r1?: number; sx?: number; sz?: number;
  /** Lightens end effectors and head a little. */
  light?: boolean;
}

const tube = (joint: PartJoint, y0: number, y1: number, r0: number, r1: number, sx = 1, sz = 1): PartSpec => ({ joint, shape: "tube", y0, y1, r0, r1, sx, sz });
const ell = (joint: PartJoint, centre: [number, number, number], radii: [number, number, number], light = false): PartSpec => ({ joint, shape: "ellipsoid", centre, radii, light });

function specs(): PartSpec[] {
  const out: PartSpec[] = [
    ell("pelvis", [0, -0.015, 0], [0.165, 0.11, 0.115]),
    tube("torso", -0.02, DIMS.abdomen + 0.02, 0.112, 0.118, 1.25, 0.8),
    tube("chest", -0.02, DIMS.chest - 0.03, 0.12, 0.15, 1.3, 0.78),
    ell("chest", [0, DIMS.chest - 0.04, 0], [0.19, 0.075, 0.105]),
    tube("neck", -0.01, DIMS.neck + 0.01, 0.045, 0.04),
    ell("head", [0, DIMS.headCentre, 0.006], [0.085, 0.108, 0.098], true),
  ];
  for (const p of ["l", "r"] as const) {
    out.push(
      ell(`${p}_arm`, [0, 0, 0], [0.058, 0.058, 0.058]),
      tube(`${p}_arm`, 0, -DIMS.upperArm, 0.05, 0.04),
      ell(`${p}_elbow`, [0, 0, 0], [0.042, 0.042, 0.042]),
      tube(`${p}_elbow`, 0, -DIMS.forearm, 0.04, 0.03),
      ell(`${p}_wrist`, [0, -0.062, 0], [0.036, 0.068, 0.019], true),
      ell(`${p}_leg`, [0, 0, 0], [0.088, 0.088, 0.088]),
      tube(`${p}_leg`, 0, -DIMS.thigh, 0.085, 0.058),
      ell(`${p}_knee`, [0, 0, 0], [0.058, 0.058, 0.058]),
      tube(`${p}_knee`, 0, -DIMS.shin, 0.056, 0.04),
      ell(`${p}_ankle`, [0, -0.04, 0.062], [0.045, 0.042, 0.125], true),
    );
  }
  return out;
}

export class Figure {
  readonly id: FigureId;
  readonly skeleton: Skeleton;
  readonly group = new THREE.Group();
  readonly meshes: THREE.Mesh[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.MeshStandardMaterial[] = [];
  private readonly base = new THREE.Color();
  private selected: PartJoint | null = null;
  private hovered: PartJoint | null = null;

  constructor(id: FigureId, tint: THREE.ColorRepresentation) {
    this.id = id;
    this.skeleton = createSkeleton();
    this.group.name = `figure.${id}`;
    this.group.add(this.skeleton.root);
    const sphere = new THREE.SphereGeometry(1, 20, 14);
    this.geometries.push(sphere);
    this.base.set(tint);
    for (const spec of specs()) {
      const mat = new THREE.MeshStandardMaterial({ color: this.base, roughness: 0.62, metalness: 0.02 });
      this.materials.push(mat);
      const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(sphere, mat);
      if (spec.shape === "ellipsoid") {
        mesh.position.set(...spec.centre!);
        mesh.scale.set(...spec.radii!);
      } else {
        // CylinderGeometry has radiusTop at +y: put r1 on whichever end is higher.
        const up = spec.y1! > spec.y0!;
        const geometry = new THREE.CylinderGeometry(up ? spec.r1! : spec.r0!, up ? spec.r0! : spec.r1!, Math.abs(spec.y1! - spec.y0!), 18, 1, false);
        this.geometries.push(geometry);
        mesh.geometry = geometry;
        mesh.position.set(0, (spec.y0! + spec.y1!) / 2, 0);
        mesh.scale.set(spec.sx ?? 1, 1, spec.sz ?? 1);
      }
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.userData.part = { figure: id, joint: spec.joint } satisfies PartInfo;
      mesh.userData.light = spec.light === true;
      (spec.joint === "pelvis" ? this.skeleton.root : this.skeleton.joints[spec.joint]).add(mesh);
      this.meshes.push(mesh);
    }
    // A small nose marks the facing direction.
    const nose = new THREE.Mesh(sphere, this.materials[5]!);
    nose.scale.set(0.017, 0.022, 0.03);
    nose.position.set(0, DIMS.headCentre - 0.005, 0.098);
    nose.userData.part = { figure: id, joint: "head" } satisfies PartInfo;
    nose.userData.light = true;
    this.skeleton.joints.head.add(nose);
    this.meshes.push(nose);
    this.applyColors();
  }

  setTint(tint: THREE.ColorRepresentation): void {
    this.base.set(tint);
    this.applyColors();
  }

  private applyColors(): void {
    const light = this.base.clone().lerp(new THREE.Color(0xffffff), 0.18);
    const seen = new Set<THREE.Material>();
    for (const m of this.meshes) {
      const mat = m.material as THREE.MeshStandardMaterial;
      if (seen.has(mat)) continue;
      seen.add(mat);
      mat.color.copy(m.userData.light ? light : this.base);
    }
    this.refreshEmphasis();
  }

  /** Points that should stay in frame: every joint plus hand, toe and head extremes. Needs fresh world matrices. */
  samplePoints(): THREE.Vector3[] {
    const pts: THREE.Vector3[] = [this.skeleton.root.getWorldPosition(new THREE.Vector3())];
    for (const name of JOINT_NAMES) pts.push(this.skeleton.joints[name].getWorldPosition(new THREE.Vector3()));
    for (const side of ["l", "r"] as const) {
      pts.push(this.skeleton.joints[`${side}_wrist`].localToWorld(new THREE.Vector3(0, -0.14, 0)));
      pts.push(this.skeleton.joints[`${side}_ankle`].localToWorld(new THREE.Vector3(0, -0.05, 0.22)));
    }
    pts.push(this.skeleton.joints.head.localToWorld(new THREE.Vector3(0, DIMS.headCentre + 0.12, 0)));
    return pts;
  }

  /** Selected = strong, hovered = faint. Applied through emissive so tint changes keep working. */
  setSelected(joint: PartJoint | null): void { this.selected = joint; this.refreshEmphasis(); }
  setHovered(joint: PartJoint | null): void { this.hovered = joint; this.refreshEmphasis(); }

  private refreshEmphasis(): void {
    for (const m of this.meshes) {
      const mat = m.material as THREE.MeshStandardMaterial;
      const joint = (m.userData.part as PartInfo).joint;
      if (joint === this.selected) { mat.emissive.setRGB(0.95, 0.8, 0.12); mat.emissiveIntensity = 0.55; }
      else if (joint === this.hovered) { mat.emissive.setRGB(0.9, 0.9, 0.9); mat.emissiveIntensity = 0.22; }
      else mat.emissiveIntensity = 0;
    }
  }

  /** World position of a joint origin; needs fresh world matrices. */
  jointWorld(joint: PartJoint, out = new THREE.Vector3()): THREE.Vector3 {
    const g = joint === "pelvis" ? this.skeleton.root : this.skeleton.joints[joint];
    return g.getWorldPosition(out);
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.meshes.length = 0;
    this.group.removeFromParent();
  }
}

export { JOINT_NAMES };
