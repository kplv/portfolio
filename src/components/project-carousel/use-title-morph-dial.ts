'use client';

import { useDialKit, type DialConfig } from 'dialkit';

export interface TitleMorph {
  /** ms */
  duration: number;
  /** CSS easing, e.g. `cubic-bezier(0.19, 1, 0.22, 1)` */
  ease: string;
  scale: boolean;
}

const textMorphDialConfig = {
  /** The title swaps on every card change, drags included, so it is a
   * high-frequency surface: 280ms on torph's expo-out curve. */
  transition: { type: 'easing' as const, duration: 0.28, ease: [0.19, 1, 0.22, 1] },
  scale: true,
} satisfies DialConfig;

export const defaultTitleMorph: TitleMorph = {
  duration: 280,
  ease: 'cubic-bezier(0.19, 1, 0.22, 1)',
  scale: true,
};

/** DialKit "Text morph" panel → torph `TextMorph` props for the carousel title. */
export function useTitleMorphDial(): TitleMorph {
  const { transition, scale } = useDialKit('Text morph', textMorphDialConfig);
  const t = transition.type === 'easing' ? transition : textMorphDialConfig.transition;
  return {
    duration: Math.round(t.duration * 1000),
    ease: `cubic-bezier(${t.ease.join(', ')})`,
    scale,
  };
}
