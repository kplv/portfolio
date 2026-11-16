'use client';

import type { ReactNode } from 'react';

import { useDialKit, type DialConfig } from 'dialkit';
import { ProjectCarousel, type ProjectCarouselProps } from '@/components/project-carousel';
import type { Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import {
  EDITIONS,
  FaceCanvas,
  PLATE_LOOK,
  type Edition,
  type EditionParams,
} from '@/components/foil-card';
import { useFraming } from './framing';

export { FramingDial } from './framing-dial';

type Look = Omit<EditionParams, 'phoneW' | 'phoneX' | 'phoneY'>;

const baseLook: Omit<Look, 'edition'> = {
  cell: 3,
  intensity: 1,
  speed: 1,
  lean: 1,
  scale: 1,
  angle: 0,
  sparkle: 1,
  body: 1,
  hue: 0,
  scan: 1,
  reach: 1,
  sparkSize: 1,
  sparkSpeed: 1,
};

/** Where each edition starts. Holographic is the tuned look; plate + light builds on it. */
const holoLook: Omit<Look, 'edition'> = {
  ...baseLook,
  cell: 4,
  lean: 0.4,
  scale: 0.55,
  scan: 0.1,
  hue: 30,
};

/** Plate + light is the promoted look: one source in src/components/foil-card. */
const plateLook: Omit<Look, 'edition'> = PLATE_LOOK;

export const EDITION_DEFAULTS: Record<Edition, Omit<Look, 'edition'>> = {
  foil: baseLook,
  holographic: holoLook,
  plate: plateLook,
};

function Face({ project, look }: { project: Project; look: Look }) {
  const accent = useResolvedProjectAccent(project);
  const f = useFraming();
  const params: EditionParams = { ...look, phoneW: f.scale, phoneX: f.x, phoneY: f.y };
  return <FaceCanvas accent={accent} src={project.image} params={params} />;
}

type ShadowSlots = Pick<ProjectCarouselProps, 'renderShadow' | 'renderFloor'>;

/** A carousel whose cards carry one Balatro edition; `overrides` are the per-frame
 *  settings and `shadow` plugs in a shadow prototype. */
export function BalatroCarousel({
  projects,
  edition,
  overrides,
  shadow,
  border,
}: {
  projects: Project[];
  edition: Edition;
  overrides?: Partial<Omit<Look, 'edition'>>;
  shadow?: ShadowSlots;
  /** drawn over the face, inside the card's clip */
  border?: (project: Project) => ReactNode;
}) {
  const look: Look = { ...EDITION_DEFAULTS[edition], ...overrides, edition };
  return (
    <ProjectCarousel
      projects={projects}
      renderFace={(p) => (
        <>
          <Face project={p} look={look} />
          {border?.(p)}
        </>
      )}
      {...shadow}
    />
  );
}

const dialConfig = {
  edition: { type: 'select', options: [...EDITIONS], default: 'plate' },
  /** CSS px per foil cell */
  cell: [3, 1, 10, 1],
  intensity: [0.8, 0, 1.5, 0.05],
  speed: [1, 0, 3, 0.05],
  lean: [1, 0, 2, 0.05],
  /** ring density: fine steps, down to 0.1 */
  scale: [0.2, 0.1, 2, 0.01],
  angle: [0, -90, 90, 1],
  sparkle: [0.5, 0, 3, 0.1],
  body: [0.85, 0, 2, 0.05],
  hue: [30, -180, 180, 1],
  scan: [0.1, 0, 3, 0.1],
  /** how far the holographic light reaches from the pointer */
  reach: [0.6, 0.2, 2, 0.05],
  sparkSize: [1, 0.5, 3, 0.1],
  sparkSpeed: [0.2, 0, 3, 0.1],
} satisfies DialConfig;

/** Same, but every look knob is a DialKit dial (open Dials in the toolbar). */
export function TunedBalatroCarousel({ projects }: { projects: Project[] }) {
  const d = useDialKit('Balatro edition', dialConfig);
  const look: Look = {
    edition: (EDITIONS.includes(d.edition as Edition) ? d.edition : 'plate') as Edition,
    cell: d.cell,
    intensity: d.intensity,
    speed: d.speed,
    lean: d.lean,
    scale: d.scale,
    angle: d.angle,
    sparkle: d.sparkle,
    body: d.body,
    hue: d.hue,
    scan: d.scan,
    reach: d.reach,
    sparkSize: d.sparkSize,
    sparkSpeed: d.sparkSpeed,
  };
  return (
    <ProjectCarousel
      projects={projects}
      renderFace={(p) => <Face project={p} look={look} />}
    />
  );
}
