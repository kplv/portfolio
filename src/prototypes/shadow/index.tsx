'use client';

/* Colourful shadows for the carousel cards: three directions on one brief
   (see plans/colourful-shadow.md). Throwaway surface: rendered only on
   /plush-jungle and reached by ProjectCarousel through its generic
   renderShadow / renderFloor slots.

   None of them animates a shadow or a blur. They are drawn once and moved
   by the transforms the ring already applies, so they cost no paint per
   frame. */

import { useMemo } from 'react';
import type { ProjectCarouselProps } from '@/components/project-carousel';
import type { Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { stopsOf, type Rgb } from '@/lib/css-color-stops';

const RADIUS = 24;
/** the navy the built-in neutral shadow uses */
const NEUTRAL: Rgb = [9 / 255, 14 / 255, 28 / 255];

const BLACK: Rgb = [0, 0, 0];

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const css = (c: Rgb, alpha: number) =>
  `rgb(${Math.round(c[0] * 255)} ${Math.round(c[1] * 255)} ${Math.round(c[2] * 255)} / ${Math.min(1, Math.max(0, alpha)).toFixed(3)})`;

const luma = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** Push a colour away from grey, so shade keeps its hue instead of going muddy. */
const saturate = (c: Rgb, k: number): Rgb => {
  const l = luma(c);
  const f = (v: number) => Math.min(1, Math.max(0, l + (v - l) * (1 + k)));
  return [f(c[0]), f(c[1]), f(c[2])];
};

/** The accent's last stop: the colour the card ends in. */
function useAccentRgb(project: Project): { accent: string; rgb: Rgb } {
  const accent = useResolvedProjectAccent(project);
  const rgb = useMemo(() => stopsOf(accent)[1], [accent]);
  return { accent, rgb };
}

/* ── A · Layered tint ────────────────────────────────────────
   How a real shadow falls off: a hard, dark contact edge, then wider
   and wider layers that get lighter and more vivid, the way light
   bouncing off a coloured surface does. Every layer is a shade of the
   card's own hue (never grey or navy), so even the tight edge reads as
   coloured and nothing looks black. `depth` runs from the deepest shade
   at the contact edge to the full vivid accent at the far end. */
const LAYERS = [
  { y: 1, blur: 2, spread: 0, alpha: 0.3, depth: 0 },
  { y: 4, blur: 8, spread: -2, alpha: 0.22, depth: 0.35 },
  { y: 12, blur: 24, spread: -6, alpha: 0.2, depth: 0.7 },
  { y: 28, blur: 48, spread: -12, alpha: 0.16, depth: 1 },
];

export function LayeredShadow({
  project,
  strength,
  reach,
  tint,
  contactOnly = false,
}: {
  project: Project;
  strength: number;
  reach: number;
  tint: number;
  contactOnly?: boolean;
}) {
  const { rgb } = useAccentRgb(project);
  const vivid = saturate(rgb, 0.5);
  const deep = mix(vivid, BLACK, 0.55);
  const shadow = (contactOnly ? LAYERS.slice(0, 2) : LAYERS)
    .map(
      (l) =>
        `0 ${(l.y * reach).toFixed(1)}px ${(l.blur * reach).toFixed(1)}px ${(l.spread * reach).toFixed(1)}px ${css(
          mix(NEUTRAL, mix(deep, vivid, l.depth), Math.min(1, tint)),
          l.alpha * strength,
        )}`,
    )
    .join(', ');
  return (
    <span
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, boxShadow: shadow, pointerEvents: 'none' }}
    />
  );
}

/* ── B · Bleed ───────────────────────────────────────────────
   Light coming through coloured glass: a blurred copy of the card's own
   gradient, a little smaller, pushed down underneath it. Both stops of
   the gradient bleed, so the shadow is not one flat colour. */
export function BleedShadow({
  project,
  strength,
  offset,
  blur,
}: {
  project: Project;
  strength: number;
  offset: number;
  blur: number;
}) {
  const { accent } = useAccentRgb(project);
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: RADIUS,
        background: accent,
        opacity: Math.min(1, strength),
        filter: `blur(${blur}px)`,
        transform: `translateY(${offset}px) scale(0.92)`,
        pointerEvents: 'none',
      }}
    />
  );
}

/* ── C · Floor pool ──────────────────────────────────────────
   The shadow belongs to the scene, not the card: one coloured pool on the
   floor under the ring, crossfading to the colour of whichever card is in
   front. The cards keep only a faint neutral contact shadow. */
function Pool({
  project,
  on,
  strength,
  blur,
}: {
  project: Project;
  on: boolean;
  strength: number;
  blur: number;
}) {
  const { rgb } = useAccentRgb(project);
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: '50%',
        background: `radial-gradient(closest-side, ${css(rgb, 0.9)}, ${css(rgb, 0)})`,
        filter: `blur(${blur}px)`,
        opacity: on ? Math.min(1, strength) : 0,
        transition: 'opacity 320ms cubic-bezier(0.25, 0.46, 0.45, 0.94)',
      }}
    />
  );
}

export function FloorPool({
  projects,
  active,
  strength,
  width,
  blur,
}: {
  projects: Project[];
  active: number;
  strength: number;
  width: number;
  blur: number;
}) {
  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        bottom: '-1%',
        width: `${width * 100}%`,
        height: '14%',
        transform: 'translateX(-50%)',
      }}
    >
      {projects.map((p, i) => (
        <Pool key={p.id} project={p} on={i === active} strength={strength} blur={blur} />
      ))}
    </div>
  );
}

export type ShadowVariant = 'layered' | 'bleed' | 'floor';
type Slots = Pick<ProjectCarouselProps, 'renderShadow' | 'renderFloor'>;

/** The slots a frame hands to ProjectCarousel, from its settings. */
export function shadowSlots(variant: ShadowVariant, v: Record<string, number>): Slots {
  if (variant === 'layered') {
    return {
      renderShadow: (p) => (
        <LayeredShadow project={p} strength={v.strength} reach={v.reach} tint={v.tint} />
      ),
    };
  }
  if (variant === 'bleed') {
    return {
      renderShadow: (p) => (
        <BleedShadow project={p} strength={v.strength} offset={v.offset} blur={v.blur} />
      ),
    };
  }
  return {
    renderShadow: (p) => <LayeredShadow project={p} strength={0.8} reach={0.5} tint={0.2} contactOnly />,
    renderFloor: (ps, i) => (
      <FloorPool projects={ps} active={i} strength={v.strength} width={v.width} blur={v.blur} />
    ),
  };
}
