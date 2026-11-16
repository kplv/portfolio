/* iOS does not round with a circle: its "continuous" corner leaves the straight
   edge earlier and eases into the curve, so the edge never suddenly turns.
   This builds that shape as an SVG path (Figma's corner smoothing; 0.6 is the
   iOS setting). A fully round end (radius = half the short side) has no room
   to smooth, so a capsule stays a capsule. */

const rad = (d: number) => (d * Math.PI) / 180;

/** Figma's corner smoothing, as an SVG path for a w×h box with one radius on every corner. */
export function squirclePath(w: number, h: number, radius: number, smoothing: number): string {
  const budget = Math.min(w, h) / 2;
  const r = Math.min(radius, budget);
  if (r <= 0) return `M0 0H${w}V${h}H0Z`;

  let s = smoothing;
  let p = (1 + s) * r;
  const maxSmoothing = budget / r - 1;
  s = Math.min(s, maxSmoothing);
  p = Math.min(p, budget);

  const arcMeasure = 90 * (1 - s);
  const arcSection = Math.sin(rad(arcMeasure / 2)) * r * Math.SQRT2;
  const angleAlpha = (90 - arcMeasure) / 2;
  const p3p4 = r * Math.tan(rad(angleAlpha / 2));
  const angleBeta = 45 * s;
  const c = p3p4 * Math.cos(rad(angleBeta));
  const d = c * Math.tan(rad(angleBeta));
  const b = (p - arcSection - c - d) / 3;
  const a = 2 * b;
  const f = (n: number) => +n.toFixed(3);

  const tr = `c ${f(a)} 0 ${f(a + b)} 0 ${f(a + b + c)} ${f(d)} a ${f(r)} ${f(r)} 0 0 1 ${f(arcSection)} ${f(arcSection)} c ${f(d)} ${f(c)} ${f(d)} ${f(b + c)} ${f(d)} ${f(a + b + c)}`;
  const br = `c 0 ${f(a)} 0 ${f(a + b)} ${f(-d)} ${f(a + b + c)} a ${f(r)} ${f(r)} 0 0 1 ${f(-arcSection)} ${f(arcSection)} c ${f(-c)} ${f(d)} ${f(-(b + c))} ${f(d)} ${f(-(a + b + c))} ${f(d)}`;
  const bl = `c ${f(-a)} 0 ${f(-(a + b))} 0 ${f(-(a + b + c))} ${f(-d)} a ${f(r)} ${f(r)} 0 0 1 ${f(-arcSection)} ${f(-arcSection)} c ${f(-d)} ${f(-c)} ${f(-d)} ${f(-(b + c))} ${f(-d)} ${f(-(a + b + c))}`;
  const tl = `c 0 ${f(-a)} 0 ${f(-(a + b))} ${f(d)} ${f(-(a + b + c))} a ${f(r)} ${f(r)} 0 0 1 ${f(arcSection)} ${f(-arcSection)} c ${f(c)} ${f(-d)} ${f(b + c)} ${f(-d)} ${f(a + b + c)} ${f(-d)}`;

  return `M ${f(w - p)} 0 ${tr} L ${w} ${f(h - p)} ${br} L ${f(p)} ${h} ${bl} L 0 ${f(p)} ${tl} Z`;
}
