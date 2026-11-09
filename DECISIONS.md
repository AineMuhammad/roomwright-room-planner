# Decisions

Choices made where the brief left room, and why.

## Product

- **Name:** "Roomwright". Change it in `src/lib/site.ts` (plus `package.json` and the README).
- **Furniture models are generated, not downloaded.** Automated downloads from Kenney were blocked,
  and the brief forbids copying assets from elsewhere. So the 31 models are built in code
  (`scripts/assets/furniture.ts`) and released CC0. Each one merges into one mesh per material, so a
  piece costs 1 to 5 draw calls. Buyers can drop in any `.glb`: models are scaled at load time to the
  manifest's real-world dimensions.
- **Textures are procedural** (canvas-drawn planks, tiles, brick and so on), so there are no image
  licenses to track and nothing extra to download.
- **Three design templates:** blank, a furnished one-bedroom apartment, and a 224-item showroom
  that exists to show off the 200+ object performance target.
- **Prices are USD in the manifest** (`currency` field). Totals are summed in integer cents.

## Plan model

- Plans are stored as one JSON document (`designs.plan`, `jsonb`). They're validated with zod on
  every save, including checks that every reference resolves (wall → vertex, opening → wall,
  item → catalog). This keeps saves atomic and makes undo/redo a simple snapshot stack.
- Walls share vertices, so dragging a corner moves every connected wall. Starting or ending a wall on
  an existing wall splits it, creating a T-junction.
- **Rooms aren't stored.** They're found by tracing faces of the wall graph, which gives floors and
  area labels for free. Walls that cross without meeting at a vertex don't form rooms. Join them by
  snapping to the wall.
- Doors and windows are positioned by their distance along a wall. When a wall shrinks they're
  clamped, and removed if they no longer fit.
- 3D walls are built from boxes around openings, not boolean (CSG) operations. That's simpler,
  robust, and cheap to rebuild on every edit.

## Interaction

- **Snapping order:** existing corner, then existing wall, then angle (15°) plus length on the grid
  (10 cm). The magnet button turns snapping off.
- **Collisions:** oriented-box separating-axis tests in 2D, plus each item's vertical range. That lets
  a wall shelf hang above a sideboard, and rugs are marked `collides: false`. A blocked drag shows
  red and snaps back on release. New items are placed at the nearest free spot (ring search).
- **Wall snapping:** floor items snap flush within 25 cm of a wall and turn to face into the room.
  Wall items (`placement: "wall"`) always hang on the nearest wall at their manifest `elevation`.
- **Drag from catalog** uses HTML drag and drop on desktop. Touch browsers don't support it, so every
  card also has an **Add** button. That's the mobile and keyboard path.
- **Keyboard:** V/W/D/N switch tools, Escape stops drawing, Tab moves through furniture, arrows
  nudge, R rotates, Delete removes, Ctrl+Z / Ctrl+Shift+Z undo and redo, Ctrl+S saves. "Add room"
  creates walls from typed dimensions for anyone who can't use a pointer.
- **Undo history** holds 200 snapshots. A drag is one step.
- **Autosave** runs 1.5 s after the last change (never mid-drag), with a status indicator, a Retry
  button, and a leave-page warning while unsaved.

## 3D

- Furniture uses one `InstancedMesh` per model part, and walls are merged into a single mesh.
  The render loop is on-demand, except in walk mode.
- **Quality toggle:** High turns on shadows, antialiasing, high-DPI rendering and procedural
  environment lighting. Low turns them off and uses smaller textures. The default is Low on small
  screens and devices with 4 or fewer cores or 4 GB of memory or less. The choice is remembered in
  `localStorage`.
- **Walk mode:** WASD or arrow keys move, dragging looks around, and on-screen buttons work on touch.
  Walls block you; doors let you through.
- **PNG export** renders the scene from straight above with an orthographic camera at up to
  2048 px. Selection outlines live on a separate layer that the export camera doesn't see.

## Accounts and sharing

- **Auth.js v5 with email and password** (scrypt hashes via `node:crypto`) and optional GitHub
  OAuth, which appears when `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET` are set. Sessions are JWT,
  because the Credentials provider requires it. The Drizzle adapter stores OAuth accounts.
- No email verification, password reset or rate limiting is included. These depend on your email
  provider and hosting. Put Vercel Firewall rate limiting or similar in front of `/api/auth` and
  `/sign-in` in production.
- **Share links** use a random 24-character token. They're read-only and kept out of search engines.
  Turning sharing off deletes the token, so old links stop working, and turning it on again creates
  a new one.

## Tooling

- TypeScript 6.0 and ESLint 9. TypeScript 7 and ESLint 10 are out, but `typescript-eslint` and
  `eslint-config-next` don't support them yet.
- pnpm 12 (with its 24-hour minimum release age for new packages).
- Local Postgres runs on port **5438** so it can sit beside other projects' databases.
- Tests use a separate database whose name must end in `_test`. The tooling refuses to run
  otherwise. Playwright builds into `.next-e2e` on port 3100, so it can run alongside `pnpm dev`.
- Headless Chromium uses SwiftShader (software WebGL), so 3D tests run on CI without a GPU.
