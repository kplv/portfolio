'use client';

import { MorphLinkRow, SIGNS, TORPH, TorphSampler, type Direction } from '@/prototypes/social-link';
import type { CanvasControl, CanvasEntry, CanvasFrame } from './registry';

const pick = (key: string, label: string, options: string[], value: number): CanvasControl => ({
  kind: 'select',
  key,
  label,
  options,
  value,
  min: 0,
  max: options.length - 1,
  step: 1,
});

const common = (duration: number): CanvasControl[] => [
  pick('signs', 'Signs', SIGNS.map((s) => s.name), 0),
  { key: 'duration', label: 'Morph (ms)', min: 100, max: 1200, step: 20, value: duration },
  { kind: 'switch', key: 'held', label: 'Hold hover', min: 0, max: 1, step: 1, value: 0 },
];

const torphNames = TORPH.map((t) => t.name);

const row = (
  direction: Direction,
  label: string,
  torph: string,
  duration: number,
): CanvasFrame => ({
  label,
  width: 560,
  height: 200,
  controls: [pick('torph', 'Torph preset', torphNames, torphNames.indexOf(torph)), ...common(duration)],
  render: (v) => (
    <MorphLinkRow
      direction={direction}
      signs={v.signs}
      torph={v.torph}
      duration={v.duration}
      held={v.held === 1}
    />
  ),
});

export const socialLinkMorph: CanvasEntry = {
  id: 'social-link-morph',
  title: 'Prototype — social link morph',
  note: 'The home page links, with a label that morphs while hovered and morphs back on leave (torph 0.2). Three directions on one axis, what the hover says: a mark, an affordance, or a line. Mouse and pen only: touch and keyboard keep the plain name. Clicks do nothing here.',
  frames: [
    row('mark', 'Mark — the name becomes a sign', 'Squash', 360),
    row('tail', 'Tail — the name stays, a sign joins it', 'Classic', 260),
    row('voice', 'Voice — the name says something', 'Mask', 400),
    {
      label: 'Torph presets — hover each',
      width: 720,
      height: 460,
      controls: [
        pick('direction', 'Direction', ['Mark', 'Tail', 'Voice'], 0),
        ...common(400),
      ],
      render: (v) => (
        <TorphSampler
          direction={(['mark', 'tail', 'voice'] as const)[v.direction]}
          signs={v.signs}
          duration={v.duration}
          held={v.held === 1}
        />
      ),
    },
  ],
};
