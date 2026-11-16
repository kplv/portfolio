'use client';

import type { Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { FoilGlint } from './foil-glint';
import { FoilHolo } from './foil-holo';

/** Card-face renderers for ProjectCarousel's `renderFace`: one per foil direction. */
function make(Face: typeof FoilHolo) {
  return function FoilFace({ project }: { project: Project }) {
    const accent = useResolvedProjectAccent(project);
    return <Face accent={accent} src={project.image} />;
  };
}

export const HoloFace = make(FoilHolo);
export const GlintFace = make(FoilGlint);
