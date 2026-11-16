'use client';

/* The plush-jungle registry. One entry per component under work;
   one frame per state worth looking at. Add a frame here whenever a
   component gains a variant — /plush-jungle is where it gets judged.
   Dev only: the route 404s in production. */

import type { ReactNode } from 'react';
import { ProjectCarousel } from '@/components/project-carousel';
import { projects } from '@/data/projects';
import type { Edition } from '@/prototypes/balatro/face-renderer';
import {
  BalatroCarousel,
  EDITION_DEFAULTS,
  FramingDial,
  MixedBalatroCarousel,
  TunedBalatroCarousel,
  WIDE_FOIL,
} from '@/prototypes/balatro';

export interface CanvasControl {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
}

export interface CanvasFrame {
  label: string;
  width: number;
  height: number;
  /** The few settings that matter most for this state, as sliders under the frame. */
  controls?: CanvasControl[];
  render: (values: Record<string, number>) => ReactNode;
}

export interface CanvasEntry {
  id: string;
  title: string;
  note?: string;
  /** Rendered once, invisibly, in both views: a home for shared DialKit panels. */
  mount?: () => ReactNode;
  frames: CanvasFrame[];
}

const visible = projects.filter((p) => !p.hidden);

/* a control whose starting value is the edition's own default, so the
   slider, the frame and the Tune dial all start from the same look */
type Look = (typeof EDITION_DEFAULTS)['foil'];

const control =
  (which: Edition, start: Partial<Look> = {}) =>
  (key: keyof Look, label: string, min: number, max: number, step: number): CanvasControl => ({
    key,
    label,
    min,
    max,
    step,
    value: { ...EDITION_DEFAULTS[which], ...start }[key],
  });

const edition = (
  label: string,
  which: Edition,
  pick: (c: ReturnType<typeof control>) => CanvasControl[],
  /** starting values that differ from the edition's own defaults; keys without a slider are held here */
  start: Partial<Look> = {},
): CanvasFrame => ({
  label,
  width: 560,
  height: 440,
  controls: pick(control(which, start)),
  render: (v) => <BalatroCarousel projects={visible} edition={which} overrides={{ ...start, ...v }} />,
});

export const canvasEntries: CanvasEntry[] = [
  {
    id: 'balatro-editions',
    title: 'ProjectCarousel — Balatro editions',
    note: 'Plate + light: a foil plate at rest, holographic light only where the pointer is. Settings under the frame; Dials has the image crop and scale.',
    mount: () => <FramingDial />,
    frames: [
      {
        label: 'Control — solid accent',
        width: 560,
        height: 440,
        render: () => <ProjectCarousel projects={visible} tunable />,
      },
      {
        label: 'Mixed — a different look on every card, dealt at random',
        width: 560,
        height: 440,
        render: () => <MixedBalatroCarousel projects={visible} />,
      },
      edition('Plate + light — foil at rest, holo only under the pointer', 'plate', (c) => [
        c('intensity', 'Intensity', 0, 1.5, 0.05),
        c('cell', 'Cell size (px)', 1, 10, 1),
        c('lean', 'Pointer pull', 0, 2, 0.05),
        c('scale', 'Ring density', 0.1, 2, 0.01),
        c('reach', 'Light reach', 0.2, 2, 0.05),
      ]),
      edition(
        'Foil — wide bands, hue-shifted',
        'foil',
        (c) => [
          c('intensity', 'Intensity', 0, 1.5, 0.05),
          c('cell', 'Cell size (px)', 1, 10, 1),
          c('speed', 'Drift speed', 0, 3, 0.05),
          c('scale', 'Band density', 0.1, 3, 0.01),
          c('angle', 'Band angle (°)', -90, 90, 5),
          c('hue', 'Hue shift (°)', -180, 180, 10),
        ],
        WIDE_FOIL,
      ),
      {
        label: 'Tune — every look knob is a dial',
        width: 560,
        height: 440,
        render: () => <TunedBalatroCarousel projects={visible} />,
      },
    ],
  },
];
