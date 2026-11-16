# Colourful shadow for the carousel cards

## Brief

Today every card casts one static, neutral shadow. We want a shadow that carries colour, so the cards sit in the page's light instead of on top of it. It must work in light and dark, with the shader background behind it, and cost almost nothing per frame.

## Recon (what we stand on)

- **Now:** `Card` in `src/components/carousel/carousel.tsx` sets `box-shadow: 0 12px 28px -10px rgba(var(--shadow-rgb), .28)`. `--shadow-rgb` is navy in light, black in dark (`carousel.module.css`). The `bare` prop (used by the parked liquid card) switches it off.
- **Motion around it:** each card sits in `.slot` (ring position, written per frame), `.float` (CSS bob) and `.card` (pointer tilt). The shadow rides on `.card`, so it moves with all three for free.
- **Colour sources we already have:** the project accent (a gradient; `stopsOf` in `src/lib/css-color-stops.ts` gives first and last stop as RGB), and the card face itself. For the Balatro faces that is a 2D canvas fed by the shared WebGL renderer, so its pixels are available to sample.
- **Surroundings:** the Unicorn shader behind the page, glass nav, light and dark themes (`tokens.css`).
- **Budget (animation-performance):** `box-shadow` is paint tier, so never animate it or its blur. Animated blur is expensive and gets laggy past about 20px. Animate `transform` and `opacity` only. Do not write per-frame CSS variables on an ancestor of many nodes. Keep promoted layers small. Add `will-change` only after a shift is seen.
- **Material rules (apple-design):** bigger surfaces read thicker, so a deeper and softer shadow. Over a busy background the shadow should separate more; over a plain one, less. Honour `prefers-reduced-transparency` and `prefers-contrast`.

## Four directions (prototype, `riff` later)

Each is a card frame in the plush jungle with its own three settings. Variants diverge on one named axis.

| | Direction | Axis | What it is | Cost |
|---|---|---|---|---|
| A | **Tinted drop** | Colour from the *token* | The same soft drop shadow, tinted with the project's accent (last gradient stop), per card | Static colour: it ignores what the face does |
| B | **Bleed** | Colour from the *pixels* | The shadow is the face itself, shrunk to about 24×34 px, scaled up under the card (bilinear blur) and offset down. It follows the foil and holo as they animate | An extra tiny copy per card, updated at a low rate |
| C | **Prism** | *Optics* | Three offset, pre-blurred layers (cyan, magenta, yellow) that fringe like a holographic print; the offset leans away from the pointer light in Plate + light | Three small layers; direction must be moved with `transform`, never by redrawing a shadow |
| D | **Floor pool** | *Scene*, not card | One coloured pool on the floor under the ring, crossfading toward the colour of whichever card is in front; cards keep a faint neutral contact shadow | One shared element, so least per-card, but cards look less separately lit |

## How colour behaves per theme

- **Light:** tinted alpha over the page (reads as coloured shade). Check contrast against the shader and the glass nav.
- **Dark:** a shadow cannot be darker than the page, so the same colour becomes a glow (`mix-blend-mode: plus-lighter` or `screen`, kept under 0.35 alpha). Verify it does not wash text on the neighbouring intro.
- **Reduced motion:** B and C stop updating (static copy, no pointer lean); D holds the colour of the front card.
- **Reduced transparency / more contrast:** fall back to A at a calm alpha.

## Performance rules for all four

1. Never animate `box-shadow` or blur radius; pre-blur once and move or fade with `transform` and `opacity`.
2. Per-card colours live on the card element, not on `.fit` or `.track`, so a change does not recalc every descendant.
3. The face copy for B is drawn at about 1/8 size and at most every 4th frame (about 15 fps).
4. Measure before and after in the DevTools Performance panel on a real mid-range phone (Recalculate Style, Paint, dropped frames). No `will-change` until a shift is seen.

## Steps

1. **Prototype** (`prototype` skill): add a `shadow` render slot to `Card` (a generic hook like `renderFace`, so production never imports `src/prototypes/`), then build A to D as frames with three controls each (for example colour strength, offset or spread, softness). Compare in the plush jungle, light and dark.
2. **Pick** (the user's call). `riff` once around the favourite.
3. **Engineer:** promote the winner into `src/components/carousel/`, move `bare` onto an explicit `shadow` prop, delete the losers and `src/prototypes/shadow/`.
4. **`/review-animations`** on anything that moves, then **`/verify`** (performance agent measures paint and dropped frames; responsive agent checks the dark glow).
5. Update `CLAUDE.md` if the workflow changed.

## Open questions

- Should the front card's shadow be stronger than the back cards', as depth cues, or should all five cards cast equally?
- Colour from the accent only, or also from the edition (foil blue, holo magenta) when a Balatro face is on?
- Is the shadow allowed to extend past the frame (nothing clips today), or kept inside the stage?
