# Roomwright: 3D room planner starter kit

Roomwright is a browser-based room planner built with Next.js and React Three Fiber. You draw walls
on a 2D floor plan with grid and angle snapping and add doors and windows, and a 3D model of the
room updates as you go. Furniture comes from a JSON-driven catalog of 31 real-sized, CC0 pieces:
drag it in, and it snaps to walls and can't overlap other pieces. You can orbit the room, look
down from above, or walk through it at eye level. Designs save to Postgres, can be shared as a
read-only link, and export as a top-down PNG or a priced shopping list CSV. The code is small,
typed and tested, so you can rebrand it, swap the catalog, or build a product on top of it.

## Screenshots

<!-- Replace with your own captures, e.g. docs/screenshots/editor.png -->
| Editor (2D + 3D) | Walkthrough | Mobile |
| --- | --- | --- |
| _screenshot placeholder_ | _screenshot placeholder_ | _screenshot placeholder_ |

## Features

- **2D floor plan editor**
  - Click to draw walls, with corner, wall (T-junction), 15° angle and 10 cm grid snapping, plus
    a live length readout while drawing.
  - Drag corners to reshape rooms. Type exact wall lengths, thickness and height.
  - Place doors and windows on walls, then drag them along the wall or resize them.
  - Rooms are detected automatically and show their floor area.
  - Dimensions in **metric or imperial** (inputs accept `2.4`, `240cm`, `7' 10"`…).
  - Pan, zoom (wheel or pinch) and fit-to-view.
- **Live 3D:** orbit, top-down and first-person walkthrough with wall collision and door passage.
  Six floor finishes and six wall finishes.
- **Furniture catalog** driven by `src/catalog/manifest.json` (model, category, price, real-world
  dimensions, thumbnail, floor or wall placement). Ships with **31 CC0 models**.
  - Drag pieces from the catalog onto the plan or the 3D view, or use the **Add** button.
  - Move pieces in 2D or 3D, rotate them (90° or 15° steps), and nudge them with the arrow keys.
  - Floor pieces snap flush to walls; wall pieces hang at their set height.
  - Collision checks stop pieces overlapping each other or walls.
  - **Undo/redo** for every change. A whole drag counts as one step.
- **Accounts and persistence:** email and password sign-in (Auth.js), with optional GitHub sign-in.
  Designs autosave to Postgres via Drizzle. The dashboard can create (from three templates),
  rename, duplicate and delete designs.
- **Sharing and export:** read-only share links you can turn on and off, a 2048 px top-down PNG,
  and a shopping list CSV with quantities, prices and a total.
- **Performance:** instanced furniture, a single merged wall mesh and on-demand rendering. A
  **quality toggle** for low-end devices turns off shadows, antialiasing and high-DPI rendering.
  The showroom template has 224 pieces.
- **Responsive and accessible** down to 375 px: labelled controls, focus rings, live save status,
  keyboard shortcuts, and loading, empty and error states throughout.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · three.js +
React Three Fiber + drei · Zustand · Zod · PostgreSQL + Drizzle ORM · Auth.js v5 · Vitest ·
Playwright · GitHub Actions. Deploys to Vercel with Neon Postgres.

## Quickstart

Requires Node.js 20.9+ (24 recommended), pnpm 10+ and Docker.

```bash
pnpm install
cp .env.example .env          # then set AUTH_SECRET: openssl rand -base64 32
pnpm db:up                    # Postgres 17 on localhost:5438 (+ a roomwright_test database)
pnpm db:migrate
pnpm db:seed                  # demo@roomwright.dev / demo-password
pnpm dev                      # http://localhost:3000
```

Shared demo link after seeding: http://localhost:3000/share/demo-riverside-apartment

### Tests

```bash
pnpm lint && pnpm typecheck
pnpm test                     # Vitest: geometry, snapping, collisions, history, store, repository
pnpm exec playwright install chromium   # first time only
pnpm test:e2e                 # Playwright: builds and starts the app on :3100 against the test DB
```

Both suites use `TEST_DATABASE_URL`. The tooling refuses to run unless that database's name ends
in `_test`, so a test can never touch real data.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string for the app, migrations and seed. Use Neon's **pooled** URL on Vercel. |
| `TEST_DATABASE_URL` | For tests | Separate Postgres database for Vitest and Playwright. Its name must end in `_test`. |
| `AUTH_SECRET` | Yes | Signs session tokens. Generate with `openssl rand -base64 32`. |
| `AUTH_GITHUB_ID` | No | GitHub OAuth app client ID. Enables "Continue with GitHub" when set together with the secret. |
| `AUTH_GITHUB_SECRET` | No | GitHub OAuth app client secret. |
| `NEXT_PUBLIC_SITE_URL` | No | Public base URL used in share links. Defaults to the current origin. |

## Deploying to Vercel with Neon

1. Push the repository to GitHub and import it in Vercel. The framework preset is detected
   automatically.
2. Add a Neon Postgres database (Vercel Marketplace → Neon). This sets `DATABASE_URL`, or you can
   paste Neon's pooled connection string yourself.
3. Add `AUTH_SECRET`, and `NEXT_PUBLIC_SITE_URL` (e.g. `https://your-app.vercel.app`). Add the
   GitHub OAuth variables too if you want GitHub sign-in, with the callback
   `https://your-app.vercel.app/api/auth/callback/github`.
4. Run migrations against the production database once from your machine:
   `DATABASE_URL="<neon url>" pnpm db:migrate`. Optionally seed demo data the same way.
5. Deploy. Repeat step 4 whenever you add a migration (`pnpm db:generate` creates them from
   `src/db/schema.ts`).

## Project structure

```
src/
  app/                    Routes: landing, (auth) sign-in/up, designs dashboard + editor, share/[token]
    designs/actions.ts    Server actions (zod-validated) for create/save/rename/duplicate/delete/share
  auth.ts                 Auth.js config (credentials + optional GitHub, Drizzle adapter)
  catalog/manifest.json   Furniture catalog (the file you edit to change furniture)
  components/
    editor/               Editor shell, store (Zustand), 2D plan canvas, catalog, inspector, dialogs
    viewer/               React Three Fiber scene: walls, floors, instanced furniture, cameras, walk mode
    plan/                 SVG plan layers shared by the editor, share page and dashboard previews
    ui/                   Buttons, fields, dialog, icons
  db/                     Drizzle schema, client and design repository
  lib/
    plan/                 Pure plan logic: geometry, rooms, snapping, mutations, openings, units, walk
    furniture/            Collision (SAT) and placement (wall snapping, free-spot search)
    export/               Shopping list + CSV, download helpers
    history.ts            Undo/redo
    materials.ts          Floor and wall finishes
scripts/                  migrate, seed, and asset generators (models + thumbnails)
public/models, thumbnails Bundled CC0 furniture
tests/unit, tests/e2e     Vitest and Playwright suites
drizzle/                  SQL migrations
```

## Customizing

- **Branding:** colours, radius and font live as CSS variables at the top of `src/app/globals.css`
  (including the floor plan palette, `--plan-*`). The product name and tagline are in
  `src/lib/site.ts`.
- **Furniture catalog:** edit `src/catalog/manifest.json`. Each item needs an `id`, `name`,
  `category`, `price`, `dimensions` (metres), `model` (`/models/x.glb`) and `thumbnail`. Optional
  fields: `placement: "wall"` with an `elevation` for wall-mounted pieces, and `collides: false`
  for rugs.
  - Any glTF binary works. It's scaled to `dimensions` at load time, with its front facing +Z.
  - Run `pnpm assets:thumbnails` to render thumbnails for new models.
  - To add a procedural piece instead, add a design to `scripts/assets/furniture.ts`, then run
    `pnpm assets:models`.
  - A unit test checks that every manifest entry has its files.
- **Materials:** add finishes to `src/lib/materials.ts`. The patterns (planks, tiles, concrete,
  carpet, paint, brick) are drawn in `src/components/viewer/textures.ts`.
- **Templates:** `src/lib/plan/samples.ts` builds plans with the same operations the editor uses.
  Add an entry to `TEMPLATES` and to the options list in `src/app/designs/new-design-dialog.tsx`.
- **Snapping and editor behaviour:** grid, angle step and capture radius are in `DEFAULT_SNAP`
  (`src/lib/plan/snapping.ts`), and the wall snap distance in `src/lib/furniture/placement.ts`.
  Wall and opening defaults are in `src/lib/plan/defaults.ts`.
- **Auth providers:** add any Auth.js provider in `src/auth.ts`.

See [DECISIONS.md](DECISIONS.md) for design choices and [CREDITS.md](CREDITS.md) for asset licenses.

## License

Commercial license — see [LICENSE.md](LICENSE.md). Not for redistribution or resale as source code. Third-party asset credits are in [CREDITS.md](CREDITS.md).
