'use client';

import {
  COLOURS,
  FLOW_SPEEDS,
  GROW_EASES,
  HOME_MORPH,
  HOME_VALUES,
  MORPHS,
  MORPH_ROW,
  MorphLinks,
  SIGNS,
} from '@/components/social-link/morph';
import type { CanvasControl, CanvasEntry } from './registry';

const pick = (
  key: string,
  label: string,
  options: { name: string }[],
  value: string,
): CanvasControl => {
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

const SPEEDS = FLOW_SPEEDS;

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
  note: 'Hover a link: its name morphs into random symbols, one for each character (Are.na gets six), new every time, and back when you leave. Torph preset sets how it changes. Related is a pack that fits each link; Combos are Helldivers stratagem codes; Copy swaps each name for a line about it. Each hover takes one of the checked colours at random, run across the symbols; emoji take it through their shape (Emoji mask), except on Accent. The icon takes the same colour and flows with it. Mouse and pen only, so phones keep the plain names. Clicks do nothing here.',
  frames: [
    {
      label: 'Hover each link',
      width: 720,
      height: 80,
      bare: true,
      controls: [
        pick('morph', 'Torph preset', MORPHS, MORPHS[HOME_MORPH.morph].name),
        pick('signs', 'Signs', SIGNS, SIGNS[HOME_MORPH.signs].name),
        {
          kind: 'checklist',
          key: 'colours',
          label: 'Colours, one per hover',
          options: COLOURS.map((c) => c.name),
          value: HOME_MORPH.colours,
          min: 0,
          max: (1 << COLOURS.length) - 1,
          step: 1,
        },
        {
          key: 'duration',
          label: 'Morph (ms)',
          min: 100,
          max: 1200,
          step: 20,
          value: HOME_MORPH.duration,
        },
        onOff('flow', 'Flowing colour', HOME_VALUES.flow ? 1 : 0),
        pick('speed', 'Flow speed', SPEEDS, HOME_VALUES.flowSpeed),
        pick('mask', 'Emoji mask', MASKS, 'Off'),
        pick('highlight', 'Highlight', HIGHLIGHTS, 'Off'),
        pick('spring', 'Highlight spring', SPRINGS, 'Springy'),
        onOff('held', 'Hold hover', 0),
        {
          key: 'surprise',
          label: 'Emoji chance (%)',
          min: 0,
          max: 100,
          step: 5,
          value: Math.round(HOME_VALUES.emojiChance * 100),
        },
        {
          key: 'emojiTimes',
          label: 'Emoji times per link',
          min: 1,
          max: 10,
          step: 1,
          value: HOME_VALUES.emojiTimes,
        },
        {
          kind: 'select',
          key: 'emojiFrom',
          label: 'Emoji from',
          options: ["The link's packs", 'Any pack'],
          value: HOME_VALUES.emojiFrom === 'Any pack' ? 1 : 0,
          min: 0,
          max: 1,
          step: 1,
        },
        // the row: how a hovered link makes room for its line
        onOff('grow', 'Make room', HOME_VALUES.room.makeRoom ? 1 : 0),
        {
          key: 'growMs',
          label: 'Room (ms)',
          min: 0,
          max: 800,
          step: 20,
          value: HOME_MORPH.growMs ?? 160,
        },
        pick('growEase', 'Room easing', GROW_EASES, HOME_VALUES.room.easing),
        { key: 'gap', label: 'Gap (px)', min: 8, max: 48, step: 4, value: 32 },
      ],
      render: (v) => (
        // a click would leave the canvas, so it does nothing here. Making room,
        // it is the home page's tight row; otherwise spaced columns
        <div
          className={v.grow === 1 ? undefined : MORPH_ROW}
          style={
            v.grow === 1
              ? { display: 'flex', alignItems: 'center', gap: v.gap, padding: '12px 8px' }
              : undefined
          }
          onClickCapture={(e) => e.preventDefault()}
        >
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
          surprise={v.surprise / 100}
          surpriseFrom={v.emojiFrom === 1 ? 'any' : 'link'}
          surpriseLimit={v.emojiTimes}
            grow={v.grow === 1}
            growMs={v.growMs}
            growEase={GROW_EASES[v.growEase].value}
          />
        </div>
      ),
    },
  ],
};
