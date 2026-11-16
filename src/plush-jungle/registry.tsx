'use client';

/* The plush-jungle registry. One entry per component under work;
   one frame per state worth looking at. Add a frame here whenever a
   component gains a variant — /plush-jungle is where it gets judged.
   Dev only: the route 404s in production. */

import type { ReactNode } from 'react';
import { projects } from '@/data/projects';
import { BLEED, BleedShadow, EDGE, LitEdge, PLATE_LOOK } from '@/components/foil-card';
import { useDialKit } from 'dialkit';
import { BalatroCarousel } from '@/prototypes/balatro';
import { CornerBox, MediaSample, type CornerMode } from '@/prototypes/corners';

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

/** The current card, with its one DialKit dial: how strong the foil is. */
function CurrentCard({ v }: { v: Record<string, number> }) {
  const d = useDialKit('Card', { intensity: [PLATE_LOOK.intensity, 0, 1.5, 0.05] });
  return (
    <BalatroCarousel
      projects={visible}
      edition="plate"
      overrides={{
        intensity: d.intensity,
        sparkle: v.sparkle,
        sparkSize: v.sparkSize,
        sparkSpeed: v.sparkSpeed,
      }}
      shadow={{
        renderShadow: (p) => (
          <BleedShadow project={p} strength={v.strength} offset={v.offset} blur={v.blur} />
        ),
      }}
      border={(p) => (
        <LitEdge project={p} width={v.edgeWidth} opacity={v.edgeOpacity} darkness={v.edgeDarkness} />
      )}
    />
  );
}

/** The project media block with one kind of corner, and its settings. */
const corner = (label: string, mode: CornerMode, controls: CanvasControl[]): CanvasFrame => ({
  label,
  width: 560,
  height: 420,
  controls: [
    ...controls,
    { kind: 'switch', key: 'overlay', label: 'Show round corner', min: 0, max: 1, step: 1, value: 0 },
  ],
  render: (v) => (
    <div style={{ position: 'absolute', inset: 24 }}>
      <CornerBox
        mode={mode}
        radius={v.radius}
        curve={v.curve ?? 2}
        smoothing={v.smoothing ?? 0}
        overlay={v.overlay === 1}
      >
        <MediaSample />
      </CornerBox>
    </div>
  ),
});

export const canvasEntries: CanvasEntry[] = [
  {
    id: 'current',
    title: 'ProjectCarousel — current',
    note: 'The version we build on: Plate + light face, the Lit edge border, and the Bleed shadow. Shadow, edge, then glitter. Dials has one knob: the foil intensity.',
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
        render: (v) => <CurrentCard v={v} />,
      },
    ],
  },
  {
    id: 'media-corners',
    title: 'Project media — corner shape',
    note: 'The media block is now 24px. iOS does not round with a circle: its corner leaves the edge earlier and eases in. Three ways to get that. Switch on "Show round corner" to see the difference as a red outline.',
    frames: [
      corner('A · Round — border-radius, a circular arc (today)', 'round', [
        ctl('radius', 'Radius (px)', 0, 60, 1, 24),
      ]),
      corner('B · CSS squircle — corner-shape: superellipse(k), Chromium only', 'css', [
        ctl('radius', 'Radius (px)', 0, 60, 1, 24),
        ctl('curve', 'Curve (1 round, 2.3 about iOS)', 1, 4, 0.05, 2.3),
      ]),
      corner('C · Smoothed path — Figma / iOS corner smoothing, every browser', 'path', [
        ctl('radius', 'Radius (px)', 0, 60, 1, 24),
        ctl('smoothing', 'Smoothing (0.6 is iOS)', 0, 1, 0.05, 0.6),
      ]),
    ],
  },
];
