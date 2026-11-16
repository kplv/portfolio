'use client';

import type { Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { BLEED } from './look';

const RADIUS = 24;

/** Light coming through coloured glass: a blurred copy of the card's own
 *  gradient, a little smaller, pushed down underneath it. Both gradient stops
 *  bleed, so the shadow is not one flat colour. Drawn once (no animated blur or
 *  shadow): the ring's transforms carry it. */
export function BleedShadow({
  project,
  strength = BLEED.strength,
  offset = BLEED.offset,
  blur = BLEED.blur,
}: {
  project: Project;
  strength?: number;
  offset?: number;
  blur?: number;
}) {
  const accent = useResolvedProjectAccent(project);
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
