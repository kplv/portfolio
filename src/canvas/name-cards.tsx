'use client';

import { NameCards, type NameCardsVariant } from '@/prototypes/name-cards';
import type { CanvasControl, CanvasEntry, CanvasFrame } from './registry';

const held: CanvasControl = {
  kind: 'switch',
  key: 'held',
  label: 'Hold hover',
  min: 0,
  max: 1,
  step: 1,
  value: 0,
};

const frame = (variant: NameCardsVariant, label: string, amount?: CanvasControl): CanvasFrame => ({
  label,
  width: 480,
  height: 100,
  bare: true,
  controls: amount ? [amount, held] : [held],
  render: (v) => (
    <NameCards variant={variant} held={v.held === 1} amount={v.amount} />
  ),
});

export const nameCards: CanvasEntry = {
  id: 'name-cards',
  title: 'Prototype — name and small cards',
  note: 'The name, photo and resume card as one thing, with no links. Hover or tap the whole, then each object. Three directions on one axis, what answers: movement, content or light.',
  frames: [
    frame('fan', 'Fan — movement', { key: 'amount', label: 'Spread (px)', min: 4, max: 40, step: 2, value: 18 }),
    frame('alive', 'Alive — content'),
    frame('foil', 'Foil — light', { key: 'amount', label: 'Tilt (deg)', min: 0, max: 30, step: 2, value: 16 }),
  ],
};
