/** Lights, mat and theme tints for the figure scene. Owns and disposes what it creates. */
import * as THREE from "three";

export interface Theme {
  dark: boolean;
  you: string;
  them: string;
  mat: string;
  matLine: string;
  edge: string;
}

export const LIGHT_THEME: Theme = { dark: false, you: "#2f6fe4", them: "#ec6a1c", mat: "#d5dbe3", matLine: "#b9c2ce", edge: "#8d98a8" };
export const DARK_THEME: Theme = { dark: true, you: "#4f8dff", them: "#ff8a3d", mat: "#2d333d", matLine: "#3f4755", edge: "#1d2128" };

/** Resolve any CSS colour (including oklch and var() results) to [r,g,b,a] using a 2D canvas, or null. */
function resolveCss(color: string): [number, number, number, number] | null {
  if (typeof document === "undefined") return null;
  try {
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return null;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0]!, d[1]!, d[2]!, d[3]! / 255];
  } catch { return null; }
}

/** Theme from the host page: the `dark` class on <html> (the app's convention), else the colour of the nearest opaque background, else the OS preference. */
export function readTheme(el: Element): Theme {
  const root = el.ownerDocument?.documentElement;
  if (root?.classList.contains("dark")) return DARK_THEME;
  if (root?.classList.contains("light")) return LIGHT_THEME;
  for (let node: Element | null = el; node; node = node.parentElement) {
    const rgba = typeof getComputedStyle === "function" ? resolveCss(getComputedStyle(node).backgroundColor) : null;
    if (rgba && rgba[3] > 0.5) return 0.2126 * rgba[0] + 0.7152 * rgba[1] + 0.0722 * rgba[2] < 128 ? DARK_THEME : LIGHT_THEME;
  }
  return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches ? DARK_THEME : LIGHT_THEME;
}

export class Stage {
  readonly scene = new THREE.Scene();
  readonly sun: THREE.DirectionalLight;
  private readonly hemi: THREE.HemisphereLight;
  private readonly matMesh: THREE.Mesh;
  private readonly grid: THREE.GridHelper;
  private readonly matMaterial: THREE.MeshStandardMaterial;
  private readonly disposables: { dispose(): void }[] = [];

  constructor(theme: Theme) {
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8890a0, 1.25);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.1);
    this.sun.position.set(2.2, 4.5, 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const cam = this.sun.shadow.camera;
    cam.left = -2.2; cam.right = 2.2; cam.top = 2.2; cam.bottom = -2.2; cam.near = 1; cam.far = 12;
    this.sun.shadow.radius = 4;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    const fill = new THREE.DirectionalLight(0xffffff, 0.55);
    fill.position.set(-3, 2, -2);
    this.scene.add(this.hemi, this.sun, fill);

    const slab = new THREE.BoxGeometry(4.4, 0.08, 4.4);
    this.matMaterial = new THREE.MeshStandardMaterial({ color: theme.mat, roughness: 0.95 });
    this.matMesh = new THREE.Mesh(slab, this.matMaterial);
    this.matMesh.position.y = -0.04;
    this.matMesh.receiveShadow = true;
    this.grid = new THREE.GridHelper(4.4, 11, theme.matLine, theme.matLine);
    this.grid.position.y = 0.002;
    const gridMaterial = this.grid.material as THREE.LineBasicMaterial;
    gridMaterial.transparent = true;
    gridMaterial.opacity = 0.7;
    this.scene.add(this.matMesh, this.grid);
    this.disposables.push(slab, this.matMaterial, this.grid.geometry, gridMaterial);
    this.applyTheme(theme);
  }

  applyTheme(theme: Theme): void {
    this.matMaterial.color.set(theme.mat);
    const gm = this.grid.material as THREE.LineBasicMaterial;
    gm.color.set(theme.matLine);
    this.hemi.intensity = theme.dark ? 1.0 : 1.25;
    this.hemi.groundColor.set(theme.dark ? 0x3a4150 : 0x8890a0);
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.disposables.length = 0;
    this.sun.shadow.map?.dispose();
    this.scene.clear();
  }
}
