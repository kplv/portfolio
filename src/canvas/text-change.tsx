'use client';

import { COLOURS, MORPHS, MorphLinks, SIGNS } from '@/prototypes/social-link';
import type { CanvasControl, CanvasEntry } from './registry';

const pick = (key: string, label: string, options: { name: string }[], value: string): CanvasControl => {
  const names = options.map((o) => o.name);
  return {
    kind: 'select',
    key,
    label,
    options: names,
    value: names.indexOf(value),
    min: 0,
    max: names.length - 1,
    step: 1,
  };
};

const onOff = (key: string, label: string, value: number): CanvasControl => ({
  kind: 'switch',
  key,
  label,
  min: 0,
  max: 1,
  step: 1,
  value,
});

/* one pass of the colour, ms */
const SPEEDS = [
  { name: 'Crawl', ms: 10000 },
  { name: 'Slow', ms: 6500 },
  { name: 'Medium', ms: 4000 },
  { name: 'Fast', ms: 2400 },
  { name: 'Frantic', ms: 1400 },
];

const HIGHLIGHTS = [
  { name: 'Card plate', value: 'plate' as const },
  { name: 'Wipe across', value: 'wipe' as const },
  { name: 'Rise up', value: 'rise' as const },
  { name: 'Off', value: 'off' as const },
];

const SPRINGS = [
  { name: 'As the cards', value: 'cards' as const },
  { name: 'Springy', value: 'springy' as const },
  { name: 'Bouncy', value: 'bouncy' as const },
];

const MASKS = [
  { name: 'Foil', value: 'foil' as const },
  { name: 'Fill the shape', value: 'fill' as const },
  { name: 'Off', value: 'off' as const },
];

export const textChange: CanvasEntry = {
  id: 'text-change',
  title: 'Prototype — text change on hover',
  note: 'Hover a link: its name morphs into random symbols, one for each character (Are.na gets six), new every time, and back when you leave. Torph preset sets how it changes. Related is a pack that fits each link; Combos are Helldivers stratagem codes. Each hover takes one of the checked colours at random, run across the symbols; emoji take it through their shape (Emoji mask), except on Accent. Mouse and pen only. Clicks do nothing here.',
  frames: [
    {
      label: 'Hover each link',
      width: 720,
      height: 80,
      bare: true,
      controls: [
        pick('morph', 'Torph preset', MORPHS, 'Glitch'),
        pick('signs', 'Signs', SIGNS, 'Combos'),
        {
          kind: 'checklist',
          key: 'colours',
          label: 'Colours, one per hover',
          options: COLOURS.map((c) => c.name),
          // every edition but the plain accent
          value: ((1 << COLOURS.length) - 1) & ~1,
          min: 0,
          max: (1 << COLOURS.length) - 1,
          step: 1,
        },
        { key: 'duration', label: 'Morph (ms)', min: 100, max: 1200, step: 20, value: 180 },
        onOff('flow', 'Flowing colour', 1),
        pick('speed', 'Flow speed', SPEEDS, 'Slow'),
        pick('mask', 'Emoji mask', MASKS, 'Foil'),
        pick('highlight', 'Highlight', HIGHLIGHTS, 'Off'),
        pick('spring', 'Highlight spring', SPRINGS, 'Springy'),
        onOff('held', 'Hold hover', 0),
      ],
      render: (v) => (
        <MorphLinks
          morph={v.morph}
          signs={v.signs}
          colours={v.colours}
          duration={v.duration}
          flow={v.flow === 1}
          flowMs={SPEEDS[v.speed].ms}
          mask={MASKS[v.mask].value}
          highlight={HIGHLIGHTS[v.highlight].value}
          spring={SPRINGS[v.spring].value}
          held={v.held === 1}
        />
      ),
    },
  ],
};
