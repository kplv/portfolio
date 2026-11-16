'use client';

import { useMemo, type CSSProperties } from 'react';
import type { Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { stopsOf, type Rgb } from '@/lib/css-color-stops';
import { EDGE } from './look';

const RADIUS = 24;
const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [1, 1, 1];

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const css = (c: Rgb, alpha: number) =>
  `rgb(${Math.round(c[0] * 255)} ${Math.round(c[1] * 255)} ${Math.round(c[2] * 255)} / ${Math.min(1, Math.max(0, alpha)).toFixed(3)})`;

/** A thin edge on the card's rounded border: pale on the top left where the
 *  light hits, in a darker shade of the card's own accent on the bottom right.
 *  A masked ring, drawn once and carried by the ring's own transforms. */
export function LitEdge({
  project,
  width = EDGE.width,
  opacity = EDGE.opacity,
  darkness = EDGE.darkness,
}: {
  project: Project;
  width?: number;
  opacity?: number;
  darkness?: number;
}) {
  const accent = useResolvedProjectAccent(project);
  const [a, b] = useMemo(() => stopsOf(accent), [accent]);
  const lit = css(mix(a, WHITE, 0.55), opacity);
  const shade = css(mix(b, BLACK, darkness), opacity * 1.4);
  const style: CSSProperties = {
    position: 'absolute',
    inset: 0,
    padding: width,
    borderRadius: RADIUS,
    background: `linear-gradient(135deg, ${lit}, transparent 45%, ${shade})`,
    mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
    maskComposite: 'exclude',
    WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
    WebkitMaskComposite: 'xor',
    pointerEvents: 'none',
  };
  return <span aria-hidden="true" style={style} />;
}
