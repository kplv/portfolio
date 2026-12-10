# Portfolio

Next.js 16 (App Router, Turbopack), React 19, CSS modules, `motion/react`, DialKit for tuning.

Before building or changing UI, read `DESIGN.md`.

## Canvas (`/canvas`) — rule

When you build or change a component, put it on the canvas as well, before calling the work done.

- `/canvas` is the dev-only page for working on components. It shows each component in its states as bordered, named frames, each with its few key settings underneath. Default view is **Page**, a grid on a scrolling page; `?view=canvas` (or the toolbar's Canvas / Page button) swaps to the **Canvas** view, a pan/zoom surface kept for when a spatial view helps. It 404s in production (`src/app/canvas/layout.tsx` and `page.tsx` both guard on `NODE_ENV`).
- Register the component in `src/canvas/registry.tsx`: one entry per component, one frame per state worth judging (default, each variant, narrow width, auto-playing, empty/long/worst-case data). A new variant is a new frame.
- Frames render the real component with real data, not a mock. If a state needs a prop to be reachable, add the prop (see `variant` and `spin` on `ProjectCarousel`) rather than faking it in the frame.
- DialKit panels for tuning sit on the real pages in development only (`src/components/dev-dials/`). The canvas has none: its frames carry their own settings. A production build must never show a panel.
- Nothing from `src/canvas/` may be imported by the app routes, so it stays out of the production bundle.
- Look at it in the browser pane (`preview_start` → `/canvas`) as part of verifying the change.

## Workflow order for a UI piece

1. **Prototype** (`prototype` skill, only when the look or feel is undecided). Build 3 genuinely different directions, each with a named axis, under `src/prototypes/<name>/`. Render them as frames on `/canvas`; the page stands in for the skill's picker. Production code gets at most a generic hook for them (for example `renderFace` on `ProjectCarousel`), never an import from `src/prototypes/`. The user picks; delete the losers and the prototype folder when the winner is promoted.
2. **Engineer.** Implement the chosen direction in `src/components/`, register its states on `/canvas`.
3. **Animation review** (`/review-animations`) on the motion that changed.
4. **`/verify`** against the dev server before calling it done.

Parked work stays working but off the page: `variant="liquid"` on `ProjectCarousel` (the WebGL plastic-bag card) is kept, with no frame, until the user asks for it back.

## Verifying UI

`/verify` runs QA, responsive/theme, visual-regression, performance and accessibility agents against the dev server. Baselines live in `.verify/baselines/`.

- Theme is stored in `localStorage.theme`; clear it before checking a colour scheme.
- The hidden browser pane throttles `requestAnimationFrame`: do not read frame rates from it.
- Never overwrite an existing baseline without the user's say-so.
