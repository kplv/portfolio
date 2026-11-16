'use client';

/* The plush-jungle registry. One entry per component under work;
   one frame per state worth looking at. Add a frame here whenever a
   component gains a variant — /plush-jungle is where it gets judged.
   Dev only: the route 404s in production. */

import type { ReactNode } from 'react';
import { projects } from '@/data/projects';
import { BLEED, BleedShadow, EDGE, LitEdge, PLATE_LOOK } from '@/components/foil-card';
import { BalatroCarousel, FramingDial } from '@/prototypes/balatro';

export interface CanvasControl {
  /** `switch` is an on/off (value 0 or 1); the default is a stepper */
  kind?: 'switch';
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

const ctl = (
  key: string,
  label: string,
  min: number,
  max: number,
  step: number,
  value: number,
): CanvasControl => ({ key, label, min, max, step, value });

export const canvasEntries: CanvasEntry[] = [
  {
    id: 'current',
    title: 'ProjectCarousel — current',
    note: 'The version we build on: Plate + light face, the Lit edge border, and the Bleed shadow. Shadow, edge, then glitter. Dials has the image crop and scale.',
    mount: () => <FramingDial />,
    frames: [
      {
        label: 'Plate + light · Lit edge · Bleed',
        width: 560,
        height: 440,
        controls: [
          ctl('strength', 'Shadow strength', 0, 1, 0.05, BLEED.strength),
          ctl('offset', 'Shadow offset (px)', 0, 80, 2, BLEED.offset),
          ctl('blur', 'Shadow blur (px)', 6, 80, 2, BLEED.blur),
          ctl('edgeWidth', 'Edge width (px)', 1, 6, 0.5, EDGE.width),
          ctl('edgeOpacity', 'Edge opacity', 0, 1, 0.05, EDGE.opacity),
          ctl('edgeDarkness', 'Edge darkness', 0, 1, 0.05, EDGE.darkness),
          ctl('sparkle', 'Glitter density', 0, 3, 0.1, PLATE_LOOK.sparkle),
          ctl('sparkSize', 'Glitter size', 0.5, 3, 0.1, PLATE_LOOK.sparkSize),
          ctl('sparkSpeed', 'Glitter speed', 0, 3, 0.1, PLATE_LOOK.sparkSpeed),
        ],
        render: (v) => (
          <BalatroCarousel
            projects={visible}
            edition="plate"
            overrides={{ sparkle: v.sparkle, sparkSize: v.sparkSize, sparkSpeed: v.sparkSpeed }}
            shadow={{
              renderShadow: (p) => (
                <BleedShadow project={p} strength={v.strength} offset={v.offset} blur={v.blur} />
              ),
            }}
            border={(p) => (
              <LitEdge
                project={p}
                width={v.edgeWidth}
                opacity={v.edgeOpacity}
                darkness={v.edgeDarkness}
              />
            )}
          />
        ),
      },
    ],
  },
];
