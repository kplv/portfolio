/* The ways torph 0.2 can get a name to its symbols. */

import { blur } from 'torph/plugins/blur';
import { dissolve } from 'torph/plugins/dissolve';
import { glitch } from 'torph/plugins/glitch';
import { neon } from 'torph/plugins/neon';
import { ripple } from 'torph/plugins/ripple';
import { scramble } from 'torph/plugins/scramble';
import { shatter } from 'torph/plugins/shatter';
import { smoke } from 'torph/plugins/smoke';
import type { ComponentProps } from 'react';
import type { TextMorph } from 'torph/react';

export interface Morph {
  name: string;
  plugins: NonNullable<ComponentProps<typeof TextMorph>['plugins']>;
  /** for a preset on its own spring, which ignores `duration`: the same spring,
   *  retimed to settle in `ms` */
  spring?: (ms: number) => { stiffness: number; damping: number };
}

/* damping ratio just over 1: at exactly 1 torph divides by zero and nothing moves */
const blurSpring = (ms: number) => {
  const w = 9.23 / (ms / 1000);
  return { stiffness: w * w, damping: 2 * 1.001 * w };
};

export const MORPHS: Morph[] = [
  { name: 'Glitch', plugins: [glitch()] },
  { name: 'Smoke', plugins: [smoke()] },
  { name: 'Dissolve', plugins: [dissolve()] },
  { name: 'Blur', plugins: [blur()], spring: blurSpring },
  { name: 'Shatter', plugins: [shatter()] },
  { name: 'Scramble', plugins: [scramble()] },
  { name: 'Ripple', plugins: [ripple()] },
  { name: 'Neon', plugins: [neon({ color: 'var(--mint-500)' })] },
];
