/** How the bottom of a card's phone fades into the page. Each style is a CSS
 *  `mask-image` value, set as `--phone-mask` on any ancestor of the cards.
 *  `eased` at 84–100 is the stylesheet's own default. */
export type PhoneMaskStyle =
  | 'smooth'
  | 'eased'
  | 'pixels'
  | 'dots'
  | 'lines'
  /* pixels with a soft fade: squares are see-through before they go */
  | 'softPixels' // scattered at random
  | 'dither' // in a regular ordered pattern
  | 'drip'; // by column, each running down to its own depth

/* the drawn styles use a 4:3 box, the card's shape; `slice` keeps their cells
   square on a card of another shape */
const W = 800;
const H = 600;

/** the same picture every time, so server and client agree and nothing shimmers */
const noise = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const n = (v: number) => +v.toFixed(2);
const box = (x: number, y: number, w: number, h: number) =>
  `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
const dot = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0z`;

/* 4x4 ordered-dither thresholds */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** how solid one cell of a soft style is: 1 whole, 0 gone */
function softAlpha(style: string, col: number, row: number, left: number): number {
  if (style === 'softPixels') return clamp(left * 2 - noise(col, row));
  if (style === 'dither') {
    const threshold = (BAYER[(row % 4) * 4 + (col % 4)] + 0.5) / 16;
    return threshold < left ? 0.35 + 0.65 * left : left * 0.35;
  }
  return clamp((left * 1.5 - noise(col, 7)) * 1.6); // drip
}

/** opacity steps the soft styles are drawn in, one path each */
const LEVELS = 6;

/**
 * @param style a PhoneMaskStyle (a dial hands it over as a string)
 * @param start where the fade starts, % of the card's height
 * @param end where nothing is left, % of the card's height
 * @param cell size of a pixel, dot or line, roughly px (drawn styles only)
 */
export function buildPhoneMask(style: string, start: number, end: number, cell: number): string {
  const to = Math.max(end, start);

  if (style === 'smooth') {
    return `linear-gradient(to bottom, #000 ${start}%, transparent ${to}%)`;
  }
  if (style === 'eased') {
    // smoothstep in nine stops: no visible edge where the fade begins
    const stops = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      const alpha = 1 - t * t * (3 - 2 * t);
      return `rgb(0 0 0 / ${n(alpha)}) ${n(start + (to - start) * t)}%`;
    });
    return `linear-gradient(to bottom, ${stops.join(', ')})`;
  }

  const y0 = (start / 100) * H;
  const span = Math.max(1, (to / 100) * H - y0);
  // the dots' solid part reaches half a row down, or pinholes show along the seam
  let d = box(0, 0, W, style === 'dots' ? y0 + cell / 2 : y0);
  const soft = style === 'softPixels' || style === 'dither' || style === 'drip';
  const shades = Array.from({ length: LEVELS }, () => '');
  for (let y = y0, row = 0; y < H; y += cell, row++) {
    const left = 1 - Math.min(1, (y - y0 + cell / 2) / span); // how much survives in this row
    if (left <= 0) break;
    if (style === 'lines') {
      d += box(0, y, W, cell * left);
      continue;
    }
    for (let x = 0, col = 0; x < W; x += cell, col++) {
      if (soft) {
        const level = Math.round(softAlpha(style, col, row, left) * LEVELS);
        if (level > 0) shades[level - 1] += box(x, y, cell, cell);
      } else if (style === 'dots') d += dot(x + cell / 2, y + cell / 2, cell * 0.72 * left);
      else if (noise(x / cell, (y - y0) / cell) < left) d += box(x, y, cell, cell);
    }
  }
  const shaded = shades
    .map((path, i) => (path ? `<path fill-opacity='${n((i + 1) / LEVELS)}' d='${path}'/>` : ''))
    .join('');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' preserveAspectRatio='xMidYMax slice' shape-rendering='${style === 'dots' ? 'auto' : 'crispEdges'}'><path d='${d}'/>${shaded}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
