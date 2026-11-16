'use client';

import { useState, useSyncExternalStore } from 'react';
import { useDialKit, type DialConfig } from 'dialkit';
import { Button } from '@/components/button';
import { ProjectCarousel } from '@/components/project-carousel';
import type { Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { BalatroFace, type EditionParams } from './balatro-face';
import { EDITIONS, type Edition } from './face-renderer';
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

/** Plate + light as tuned by hand: quieter than holographic, more foil than holo. */
const plateLook: Omit<Look, 'edition'> = {
  ...holoLook,
  intensity: 0.8,
  cell: 3,
  lean: 1,
  scale: 0.2,
  body: 0.85,
  reach: 0.6,
};

/** The wide-band, hue-shifted foil (the look first seen in the Tune frame). */
export const WIDE_FOIL: Partial<Omit<Look, 'edition'>> = {
  intensity: 0.6,
  cell: 5,
  scale: 0.3,
  hue: 30,
  body: 0.85,
};

export const EDITION_DEFAULTS: Record<Edition, Omit<Look, 'edition'>> = {
  foil: baseLook,
  holographic: holoLook,
  plate: plateLook,
};

function Face({ project, look }: { project: Project; look: Look }) {
  const accent = useResolvedProjectAccent(project);
  const f = useFraming();
  const params: EditionParams = { ...look, phoneW: f.scale, phoneX: f.x, phoneY: f.y };
  return <BalatroFace accent={accent} src={project.image} params={params} />;
}

/** A carousel whose cards carry one Balatro edition; `overrides` are the per-frame sliders. */
export function BalatroCarousel({
  projects,
  edition,
  overrides,
}: {
  projects: Project[];
  edition: Edition;
  overrides?: Partial<Omit<Look, 'edition'>>;
}) {
  const look: Look = { ...EDITION_DEFAULTS[edition], ...overrides, edition };
  return (
    <ProjectCarousel projects={projects} renderFace={(p) => <Face project={p} look={look} />} />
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
  sparkle: [1, 0, 3, 0.1],
  body: [0.85, 0, 2, 0.05],
  hue: [30, -180, 180, 1],
  scan: [0.1, 0, 3, 0.1],
  /** how far the holographic light reaches from the pointer */
  reach: [0.6, 0.2, 2, 0.05],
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
  };
  return (
    <ProjectCarousel projects={projects} renderFace={(p) => <Face project={p} look={look} />} />
  );
}

/* ── one carousel, every look ────────────────────────────── */

const LOOKS: { name: string; look: Look }[] = [
  { name: 'Plate + light', look: { ...plateLook, edition: 'plate' } },
  { name: 'Foil, wide bands', look: { ...baseLook, ...WIDE_FOIL, edition: 'foil' } },
  { name: 'Holographic', look: { ...holoLook, edition: 'holographic' } },
  { name: 'Foil', look: { ...baseLook, edition: 'foil' } },
];

/** `n` look indices, dealt like a shuffled deck: every look once before any repeats. */
function deal(n: number): number[] {
  const out: number[] = [];
  while (out.length < n) {
    const deck = LOOKS.map((_, i) => i);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    out.push(...deck);
  }
  return out.slice(0, n);
}

/** Every card carries a different look, dealt at random; Shuffle deals again. */
export function MixedBalatroCarousel({ projects }: { projects: Project[] }) {
  const [hand, setHand] = useState(() => deal(projects.length));
  /* the deal is random, so anything that prints it waits for the client */
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <ProjectCarousel
        projects={projects}
        renderFace={(p) => {
          const i = projects.findIndex((x) => x.id === p.id);
          return <Face project={p} look={LOOKS[hand[i] ?? 0].look} />;
        }}
      />
      {mounted && (
        <ul
          style={{
            position: 'absolute',
            top: 16,
            left: 20,
            margin: 0,
            padding: 0,
            listStyle: 'none',
            pointerEvents: 'none',
            fontSize: 'var(--text-tertiary-size)',
            lineHeight: 'var(--text-tertiary-line-height)',
            color: 'color-mix(in srgb, var(--text-primary-color) 60%, transparent)',
          }}
        >
          {projects.map((p, i) => (
            <li key={p.id}>
              {p.name}: {LOOKS[hand[i] ?? 0].name}
            </li>
          ))}
        </ul>
      )}
      <div style={{ position: 'absolute', right: 12, bottom: 12, zIndex: 2 }}>
        <Button label="Shuffle" onClick={() => setHand(deal(projects.length))} />
      </div>
    </div>
  );
}
