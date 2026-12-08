'use client';

import type { ProjectCarouselProps } from '@/components/project-carousel';
import type { Project } from '@/data/projects';
import { useMemo } from 'react';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { BleedShadow } from './bleed-shadow';
import { FaceCanvas, type EditionParams } from './face-canvas';
import { LitEdge } from './lit-edge';
import { FRAMING, PLATE_LOOK } from './look';

const PARAMS: EditionParams = { ...PLATE_LOOK, edition: 'plate', ...FRAMING };

export type Framing = typeof FRAMING;

/** The project card: the thumbnail on its accent, a foil plate with holographic
 *  light under the pointer, and the Lit edge border over it. `framing` places
 *  the phone for a card that is not the home card's shape (e.g. a 4:3 one). */
export function FoilCardFace({ project, framing }: { project: Project; framing?: Framing }) {
  const accent = useResolvedProjectAccent(project);
  const phoneW = framing?.phoneW;
  const phoneX = framing?.phoneX;
  const phoneY = framing?.phoneY;
  const params = useMemo<EditionParams>(
    () =>
      phoneW == null || phoneX == null || phoneY == null
        ? PARAMS
        : { ...PARAMS, phoneW, phoneX, phoneY },
    [phoneW, phoneX, phoneY],
  );
  return (
    <>
      <FaceCanvas accent={accent} src={project.image} params={params} />
      <LitEdge project={project} />
    </>
  );
}

/** Spread into ProjectCarousel: the face and its Bleed shadow. */
export const foilCardSlots: Pick<ProjectCarouselProps, 'renderFace' | 'renderShadow'> = {
  renderFace: (p) => <FoilCardFace project={p} />,
  renderShadow: (p) => <BleedShadow project={p} />,
};
