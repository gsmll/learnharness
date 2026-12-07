# Third-party software

The plugin itself is AGPL-3.0-only (`LICENSE`). `npm run build` writes the full licence text of every package that ends up
in the shipped bundles to `dist/THIRD-PARTY-LICENSES.txt`.

| Package | Version | License | Used for |
| --- | --- | --- | --- |
| [three](https://github.com/mrdoob/three.js) | 0.187.0 | MIT | WebGL renderer, scene graph and math for the 3D figure viewer (`src/three`). Bundled with esbuild and loaded lazily, no CDN. |
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | 6.0.1 | MIT | FSRS-6 spaced repetition (`src/mastery.ts`). |
| [@dimforge/rapier3d-compat](https://github.com/dimforge/rapier.js) | 0.12.0 | Apache-2.0 | Ragdoll physics for the roll scene (`src/three/roll/physics.ts`). Lazy-loaded WASM (base64 in the compat build), never in the initial bundle. |
| @types/three (dev only) | 0.187.0 | MIT | Type declarations; not shipped. |

## Model assets

`assets/models/quaternius-fighter.glb` is derived from the **Quaternius Universal Base Characters — Standard** pack
(`Superhero_Male_FullBody.gltf`), released under **CC0 1.0 Universal**. The pack's licence text and the full CC0 legal
code are reproduced in `assets/models/LICENSE-models.txt`, which ships with the model. Changes: packed to GLB, removed
normal/roughness maps, resized textures to 1024 px and re-encoded as WebP; geometry, skin weights and bone names are
unchanged. The Standard free pack has the Superhero-proportion male body; the Regular/Teen proportions are in the paid
Source pack, so the plugin scales this body per athlete (0.92–1.15) instead. No Mixamo or other non-CC0 assets are
included.

## Considered and not used

**mannequin.js** (`mannequin-js` 5.2.3, GPL-3.0, Pavel Boytchev) was evaluated as the figure model. Its licence is compatible with
this plugin, but it was not adopted: its `scene.js` creates a `WebGLRenderer`, appends a canvas to `document.body`, adds a
favicon and a `<meta viewport>` and registers `resize` handlers when merely imported, so it cannot coexist with a renderer we
own and dispose; its `Joint` classes mutate Euler order on every property access, which makes limits, tweening and inverse
kinematics awkward; and it carries a 44 kB font for labels. The figure here is our own rig (`src/rpg/poses/rig.ts`,
`src/three/figure.ts`), with joint names following mannequin.js for familiarity. No mannequin.js code or data is included.
