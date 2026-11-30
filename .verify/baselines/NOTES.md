# Visual baselines (recorded 2026-11-16, branch carousel-experiment, working tree with uncommitted changes)

Capture method: built-in browser screenshots (JPEG, auto-downscaled: 1440x900 -> 800x500, 375x812 -> 750x1624 @2x) converted to PNG with sips.
Treat as coarse references: compare layout/positions/colors, not pixels. Shader background and intro morph are never pixel-stable.

Settle time: intro blur/morph takes 10-30s in this pane (dev server, heavy shader). Wait until text is crisp before shooting.
Theme: app persists localStorage "theme"; to force a scheme, set resize_window colorScheme AND run localStorage.removeItem('theme') then reload.

Files
- home-{1440,375}-{light,dark}.png : "/" as rendered, INCLUDING DialKit dev panels (Carousel + Text morph). At 375 the panels cover the whole page.
- home-{1440,375}-{light,dark}-nopanels.png : same, with `.dialkit-root` hidden at runtime (DOM display:none only) = the real UI.
- about-{1440,375}-{light,dark}.png : "/about" (no DialKit panels on this route).

Expected layout
- Home 1440: top-left name "Denis Kopylov", intro copy (2 lines), links row LinkedIn / Are.na / About. Top-right theme toggle (sun/moon). Project carousel upper right (~x 430-740 of 800, y 35-285): fan of 3 cards (green left, teal/gradient front, blue right), slight rotation, soft shadow. Title "Ostrom" appears under cards ONLY on hover (opacity 0 otherwise; intended). Shader background: light = white with colored streaks bottom-center/right; dark = near-black with RGB pixel streaks.
- Home 375: name top-left, theme toggle top-right, intro wraps to 4 lines, links row, carousel centered ~y 840-1250 (of 1624), title "Ostrom" always visible under cards.
- About 1440: "Go Back" pill top-left, centered column: blob-masked portrait with tilted "Resume 1.3 MB" card to its right, 3 centered paragraphs, no theme toggle.
- About 375: Go Back pill top-left (touches top of portrait blob), portrait + Resume card, paragraphs wrap; last paragraph runs below fold.
