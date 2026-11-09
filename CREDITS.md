# Credits

## 3D models and thumbnails

All 31 furniture models in `public/models/*.glb` and their thumbnails in `public/thumbnails/*.png`
were created for this kit. They are generated from code in `scripts/assets/furniture.ts` and
`scripts/assets/model-builder.ts` (rendered by `scripts/assets/render-thumbnails.ts`), and are
dedicated to the public domain:

- **License:** CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)
- **Source:** this repository

## Textures

Floor and wall finishes are drawn procedurally at runtime (`src/components/viewer/textures.ts`).
There are no image textures to license.

## Icons

The UI icons in `src/components/ui/icons.tsx` were drawn for this kit and are CC0 1.0.

## Fonts

The UI uses the operating system's font stack. No font files are bundled.

## Software

Runtime and build dependencies are installed from npm and keep their own licenses
(mostly MIT, plus ISC and Apache-2.0). Key packages: Next.js (MIT), React (MIT), three.js (MIT),
@react-three/fiber (MIT), @react-three/drei (MIT), Drizzle ORM (Apache-2.0), Auth.js (ISC),
Zod (MIT), Zustand (MIT), Tailwind CSS (MIT). Run `pnpm licenses list` for the full list.

## Swapping in other free models

Good sources of CC0 furniture if you want more pieces:
- Kenney Furniture Kit — https://kenney.nl/assets/furniture-kit (CC0)
- Poly Haven models — https://polyhaven.com/models (CC0)

Add the `.glb` under `public/models`, an entry in `src/catalog/manifest.json`, run
`pnpm assets:thumbnails`, and list the source and license here.

## Marketing images

`public/marketing/editor.webp` is a screenshot of this app, captured for the landing page. It is
CC0 1.0. Replace it with a capture of your own branded build.
