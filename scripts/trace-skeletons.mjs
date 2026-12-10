/* Measures every picture the projects use and traces its shape into a small SVG
   path, shown as a skeleton while the picture loads.

   A transparent PNG (the phone thumbnails) is traced from its alpha. An opaque
   one is traced from what differs from its background, estimated from the four
   corners so a gradient is not taken for content.

   Traced fine, with the pixel steps averaged out and each join rounded, so the
   outline stays smooth when it is drawn large.

   Run after adding or changing a picture:  node scripts/trace-skeletons.mjs */

import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const GRID = 640; // trace width, px
const AVERAGE = 4; // points each side that a step of the outline is averaged over
const EPS = 0.9; // how far a simplified outline may stray, grid px
const ROUND = 8; // how far into each side a join is rounded, grid px
const MIN_AREA = 0.004; // smaller specks are dropped
const TOO_FULL = 0.82; // an opaque picture that is nearly all content has no shape to show

const data = readFileSync('src/data/projects.ts', 'utf8');
const sources = [...new Set([...data.matchAll(/'(\/images\/[^']+\.(?:png|jpe?g|webp))'/g)].map((m) => m[1]))];

async function mask(file) {
  const meta = await sharp(file).metadata();
  const w = GRID;
  const h = Math.round((GRID * meta.height) / meta.width);
  const px = await sharp(file).resize(w, h, { fit: 'fill' }).ensureAlpha().raw().toBuffer();
  const at = (x, y) => (y * w + x) * 4;
  let seeThrough = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] < 250) seeThrough++;
  const transparent = seeThrough > w * h * 0.02;

  const corner = (x, y) => [0, 1, 2].map((c) => px[at(x, y) + c]);
  const [tl, tr, bl, br] = [corner(1, 1), corner(w - 2, 1), corner(1, h - 2), corner(w - 2, h - 2)];
  const solid = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      if (transparent) {
        solid[y * w + x] = px[i + 3] > 96 ? 1 : 0;
        continue;
      }
      const u = x / (w - 1);
      const v = y / (h - 1);
      const off = Math.max(
        ...[0, 1, 2].map((c) =>
          Math.abs(px[i + c] - ((tl[c] * (1 - u) + tr[c] * u) * (1 - v) + (bl[c] * (1 - u) + br[c] * u) * v)),
        ),
      );
      solid[y * w + x] = off > 22 ? 1 : 0;
    }
  return { solid, w, h, transparent };
}

/** what the corners cannot reach is inside a shape: fill it */
function fillHoles(solid, w, h) {
  const outside = new Uint8Array(w * h);
  const stack = [0, w - 1, (h - 1) * w, h * w - 1].filter((i) => !solid[i]);
  stack.forEach((i) => (outside[i] = 1));
  while (stack.length) {
    const i = stack.pop();
    const x = i % w;
    const y = (i - x) / w;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      const j = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || solid[j] || outside[j]) continue;
      outside[j] = 1;
      stack.push(j);
    }
  }
  return outside.map((o) => (o ? 0 : 1));
}

/** the boundary of the filled cells, chained into closed loops */
function loops(fill, w, h) {
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && fill[y * w + x];
  const next = new Map();
  const add = (a, b, c, d) => {
    const key = `${a},${b}`;
    next.set(key, [...(next.get(key) ?? []), [c, d]]);
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      if (!on(x, y - 1)) add(x, y, x + 1, y);
      if (!on(x + 1, y)) add(x + 1, y, x + 1, y + 1);
      if (!on(x, y + 1)) add(x + 1, y + 1, x, y + 1);
      if (!on(x - 1, y)) add(x, y + 1, x, y);
    }
  const out = [];
  for (const start of next.keys()) {
    while (next.get(start)?.length) {
      const loop = [start.split(',').map(Number)];
      let key = start;
      while (next.get(key)?.length) {
        const to = next.get(key).pop();
        loop.push(to);
        key = `${to[0]},${to[1]}`;
        if (key === start) break;
      }
      out.push(loop);
    }
  }
  return out;
}

/** Ramer–Douglas–Peucker: drop points that sit within `eps` of the line */
function simplify(points, eps) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0];
  const [bx, by] = points[points.length - 1];
  const len = Math.hypot(bx - ax, by - ay);
  let far = 0;
  let dist = 0;
  points.forEach(([x, y], i) => {
    const d = len ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len : Math.hypot(x - ax, y - ay);
    if (d > dist) [far, dist] = [i, d];
  });
  if (dist <= eps) return [points[0], points[points.length - 1]];
  return [...simplify(points.slice(0, far + 1), eps).slice(0, -1), ...simplify(points.slice(far), eps)];
}

/** a closed loop of pixel steps, each point averaged with its neighbours */
function smooth(loop) {
  const ring = loop.slice(0, -1);
  const n = ring.length;
  const k = Math.min(AVERAGE, Math.floor(n / 8));
  const out = ring.map((_, i) => {
    let x = 0;
    let y = 0;
    for (let j = -k; j <= k; j++) {
      const p = ring[(i + j + n) % n];
      x += p[0];
      y += p[1];
    }
    return [x / (2 * k + 1), y / (2 * k + 1)];
  });
  return [...out, out[0]];
}

/** the polygon with each join turned into a short curve */
function curve(points) {
  const n = points.length;
  const f = (v) => Math.round(v); // under a screen pixel on this grid, and half the file
  const toward = ([x, y], [tx, ty]) => {
    const len = Math.hypot(tx - x, ty - y) || 1;
    const t = Math.min(ROUND, len / 2) / len;
    return `${f(x + (tx - x) * t)} ${f(y + (ty - y) * t)}`;
  };
  return (
    points
      .map((p, i) => {
        const from = toward(p, points[(i - 1 + n) % n]);
        const to = toward(p, points[(i + 1) % n]);
        return `${i ? 'L' : 'M'}${from}Q${f(p[0])} ${f(p[1])} ${to}`;
      })
      .join('') + 'Z'
  );
}

const area = (loop) =>
  Math.abs(loop.reduce((s, [x, y], i) => {
    const [nx, ny] = loop[(i + 1) % loop.length];
    return s + x * ny - nx * y;
  }, 0)) / 2;

const entries = [];
for (const src of sources) {
  const { solid, w, h, transparent } = await mask(`public${src}`);
  const fill = fillHoles(solid, w, h);
  const share = fill.reduce((s, v) => s + v, 0) / (w * h);
  const shapes = loops(fill, w, h).filter((l) => area(l) > w * h * MIN_AREA);
  // a cut-out phone fills its file: that rounded outline is the shape
  if (!shapes.length || (!transparent && share > TOO_FULL)) {
    console.log('no shape  ', src, `(${Math.round(share * 100)}% content)`);
    continue;
  }
  const d = shapes
    .map((l) => curve(simplify(smooth(l), EPS).slice(0, -1)))
    .join('');
  entries.push(`  '${src}': { w: ${w}, h: ${h}, d: '${d}' },`);
  console.log('traced    ', src, `${d.length} chars`);
}

writeFileSync(
  process.env.OUT ?? 'src/data/skeletons.ts',
  `/* Generated by scripts/trace-skeletons.mjs: do not edit by hand. */\n\nexport const SKELETONS: Record<string, { w: number; h: number; d: string }> = {\n${entries.join('\n')}\n};\n`,
);
console.log(`${entries.length} of ${sources.length} traced`);
