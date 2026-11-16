'use client';

/* Card borders for the carousel: three directions on one brief — a 2px edge
   in a darker shade of each card's own accent, kept quiet. Throwaway surface:
   rendered only on /plush-jungle, laid over the face by BalatroCarousel's
   `border` slot. Drawn once and moved by the ring's own transforms. */

import { useMemo, type CSSProperties } from 'react';
import type { Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { stopsOf, type Rgb } from '@/lib/css-color-stops';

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

/** A ring `width` thick that follows the box's rounded edge, filled with `background`. */
function Ring({
  width,
  inset = 0,
  radius = RADIUS,
  background,
}: {
  width: number;
  inset?: number;
  radius?: number;
  background: string;
}) {
  const style: CSSProperties = {
    position: 'absolute',
    inset,
    padding: width,
    borderRadius: radius,
    background,
    mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
    maskComposite: 'exclude',
    WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
    WebkitMaskComposite: 'xor',
    pointerEvents: 'none',
  };
  return <span aria-hidden="true" style={style} />;
}

function useStops(project: Project): [Rgb, Rgb] {
  const accent = useResolvedProjectAccent(project);
  return useMemo(() => stopsOf(accent), [accent]);
}

/* ── A · Hairline rim ────────────────────────────────────────
   One even ring all round, the card's own gradient taken darker, so the
   edge reads as the same material in shade. */
export function HairlineRim({
  project,
  width,
  opacity,
  darkness,
}: {
  project: Project;
  width: number;
  opacity: number;
  darkness: number;
}) {
  const [a, b] = useStops(project);
  const from = css(mix(a, BLACK, darkness), opacity);
  const to = css(mix(b, BLACK, darkness), opacity);
  return <Ring width={width} background={`linear-gradient(180deg, ${from}, ${to})`} />;
}

/* ── B · Lit edge ────────────────────────────────────────────
   The ring has a light side: pale where the light hits (top left), dark
   where it falls away (bottom right), like the rim of a physical card. */
export function LitEdge({
  project,
  width,
  opacity,
  darkness,
}: {
  project: Project;
  width: number;
  opacity: number;
  darkness: number;
}) {
  const [a, b] = useStops(project);
  const lit = css(mix(a, WHITE, 0.55), opacity);
  const shade = css(mix(b, BLACK, darkness), opacity * 1.4);
  return <Ring width={width} background={`linear-gradient(135deg, ${lit}, transparent 45%, ${shade})`} />;
}

/* ── C · Inner keyline ───────────────────────────────────────
   Not on the edge at all: a thin frame set in from it, the way a printed
   card has a border inside the cut. The edge itself stays clean. */
export function InnerKeyline({
  project,
  width,
  opacity,
  darkness,
  gap,
}: {
  project: Project;
  width: number;
  opacity: number;
  darkness: number;
  gap: number;
}) {
  const [a, b] = useStops(project);
  const from = css(mix(a, BLACK, darkness), opacity);
  const to = css(mix(b, BLACK, darkness), opacity);
  return (
    <Ring
      width={width}
      inset={gap}
      radius={Math.max(0, RADIUS - gap)}
      background={`linear-gradient(180deg, ${from}, ${to})`}
    />
  );
}

export type BorderVariant = 'rim' | 'lit' | 'keyline';

function Border({
  project,
  variant,
  v,
}: {
  project: Project;
  variant: BorderVariant;
  v: Record<string, number>;
}) {
  if (variant === 'rim')
    return <HairlineRim project={project} width={v.width} opacity={v.opacity} darkness={v.darkness} />;
  if (variant === 'lit')
    return <LitEdge project={project} width={v.width} opacity={v.opacity} darkness={v.darkness} />;
  return (
    <InnerKeyline
      project={project}
      width={v.width}
      opacity={v.opacity}
      darkness={v.darkness ?? 0.5}
      gap={v.gap}
    />
  );
}

/** The `border` slot a frame hands to BalatroCarousel, from its settings. */
export function borderSlot(variant: BorderVariant, v: Record<string, number>) {
  return function renderBorder(p: Project) {
    return <Border project={p} variant={variant} v={v} />;
  };
}
