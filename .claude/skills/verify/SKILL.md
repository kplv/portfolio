---
name: verify
description: "Use after a UI change to check it in the real browser. Launches parallel QA, responsive/dark-mode, visual-regression, performance and accessibility agents against the dev server and reports pass/fail with screenshots. Trigger on /verify, 'check this works', or 'test the page'."
---

# Verify

Run five independent checks against the running dev server, in parallel, and merge their findings into one report. Each check is a subagent with a narrow brief so it stays focused and doesn't inherit the engineer's assumptions.

## Setup (once, by you)

1. `git diff --stat main` to see what changed, and decide which routes it touches:
   - `/` home (carousel, intro text, shader background)
   - `/about`
   - `/<slug>` project detail pages (slugs are in `src/data/projects.ts`)
2. Start the dev server with `preview_start {name: "dev"}` (port 3000). Never start it with Bash. Reuse it if already running.
3. Run `npx tsc --noEmit` and `npm run lint`. If either fails, stop and report; no point screenshotting broken code.
4. Spawn the five agents below **in one message** so they run in parallel. Give each: the changed files, the routes to check, the dev server URL, and the scratchpad path for screenshots. Use `subagent_type: general-purpose`. Each agent must use its own browser tab (`tabs_create`) so they don't fight over one page.

## The five checks

### 1. QA / behavior
Drive the page like a user. For every affected route:
- Load it, read `read_console_messages` (errors and warnings) and `read_network_requests` (4xx/5xx, failed assets).
- Exercise every interaction the diff touches: carousel drag/arrows/keyboard, card hover and click, route transitions, links, document link, navigation header.
- Check the state after each interaction with `read_page`, not just a screenshot.
- Try to break it: rapid repeated clicks, interrupting a transition mid-flight, browser back/forward.
Report: what was tried, what happened, anything unexpected.

### 2. Responsive and theme
Resize with `resize_window` to 375x812 (mobile), 768x1024 (tablet), then desktop. For each width, in both `colorScheme: light` and `dark`:
- Screenshot each affected route.
- Look for horizontal scroll, clipped or overlapping text, content under the notch, tap targets under 44px, the shader background misplaced (this broke on mobile before), low contrast in dark mode.
- Reset with `resize_window {preset: "desktop"}` when finished.

### 3. Visual regression
Baselines live in `.verify/baselines/<route>-<width>-<scheme>.png` (create the folder if missing).
- Screenshot each affected route at 1440 and 375 in light and dark, after animations settle (wait ~1.5s; the shader and intro morph never fully stop, so allow small diffs there).
- If a baseline exists, compare and describe every visible difference, saying which are intended by the diff and which are not.
- If none exists, save the screenshot as the new baseline and say so. Never overwrite an existing baseline; the user approves updates.

### 4. Performance
- Navigate fresh to each affected route and read timings with `javascript_tool` (`performance.getEntriesByType('navigation')`, `largest-contentful-paint`, `layout-shift` entries, long tasks over 50ms).
- While the carousel/shader is animating, sample frame times with `requestAnimationFrame` for 3s and report dropped frames (frames over 20ms).
- Read the diff for the usual causes (see the `animation-performance` skill): animating layout properties, missing `will-change` discipline, work in scroll/drag handlers, large unoptimized images, shader resolution.
- Report numbers, not adjectives. Flag anything above LCP 2.5s, CLS 0.1 or more than 5% dropped frames.

### 5. Accessibility
- `read_page` with `filter: "all"` per route: check heading order, landmarks, labels on icon-only buttons, alt text, link names.
- Tab through the whole page with the keyboard: visible focus ring, logical order, no traps, carousel operable without a mouse.
- Emulate reduced motion where possible (or read the CSS/JS for `prefers-reduced-motion` handling) and confirm motion is toned down.
- Check text contrast on the glass cards and over the shader in both themes.

## Report

One table, then details only for failures:

| Check | Result | Notes |
|---|---|---|
| QA | pass / fail | one line |
| Responsive + theme | ... | |
| Visual regression | ... | |
| Performance | ... | numbers |
| Accessibility | ... | |

For each failure: route, viewport/theme, what is wrong, the screenshot path, and the likely file. Do not fix anything unless asked; verification and implementation stay separate so the checks stay honest. Say plainly which checks could not run and why.

## Notes

- Dev mode is slower than production. Treat performance numbers as relative; for real numbers run `npm run build && npm start` and point the performance agent at that port.
- The user may be watching the browser pane. Keep tabs tidy and close the ones you open.
