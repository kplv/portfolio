import { converter, parse } from 'culori';

const toRgb = converter('rgb');
const COLOR = /(?:oklch|oklab|rgba?|hsla?|lab|lch|color)\([^)]*\)|#[0-9a-fA-F]{3,8}\b/g;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export type Rgb = [number, number, number];

function toTriplet(css: string): Rgb {
  const c = toRgb(parse(css));
  return c ? [clamp01(c.r), clamp01(c.g), clamp01(c.b)] : [0.2, 0.4, 1];
}

/** First and last colour of a CSS colour or gradient, as 0..1 RGB (for shaders). */
export function stopsOf(css: string): [Rgb, Rgb] {
  const found = css.match(COLOR) ?? [css];
  const first = toTriplet(found[0]);
  if (found.length === 1) {
    return [first.map((v) => v + (1 - v) * 0.2) as Rgb, first];
  }
  return [first, toTriplet(found[found.length - 1])];
}
