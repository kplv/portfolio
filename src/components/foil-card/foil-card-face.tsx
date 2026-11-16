'use client';

import type { ProjectCarouselProps } from '@/components/project-carousel';
import type { Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { BleedShadow } from './bleed-shadow';
import { FaceCanvas, type EditionParams } from './face-canvas';
import { LitEdge } from './lit-edge';
import { FRAMING, PLATE_LOOK } from './look';

const PARAMS: EditionParams = { ...PLATE_LOOK, edition: 'plate', ...FRAMING };

/** The project card: the thumbnail on its accent, a foil plate with holographic
 *  light under the pointer, and the Lit edge border over it. */
export function FoilCardFace({ project }: { project: Project }) {
  const accent = useResolvedProjectAccent(project);
  return (
    <>
      <FaceCanvas accent={accent} src={project.image} params={PARAMS} />
      <LitEdge project={project} />
    </>
  );
}

/** Spread into ProjectCarousel: the face and its Bleed shadow. */
export const foilCardSlots: Pick<ProjectCarouselProps, 'renderFace' | 'renderShadow'> = {
  renderFace: (p) => <FoilCardFace project={p} />,
  renderShadow: (p) => <BleedShadow project={p} />,
};
