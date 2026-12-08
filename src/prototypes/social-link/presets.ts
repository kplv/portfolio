/* What a social link can turn into on hover, and how torph 0.2 gets it there. */

import { classic } from 'torph';
import { blur } from 'torph/plugins/blur';
import { flap } from 'torph/plugins/flap';
import { glitch } from 'torph/plugins/glitch';
import { inflate } from 'torph/plugins/inflate';
import { mask } from 'torph/plugins/mask';
import { neon } from 'torph/plugins/neon';
import { roll } from 'torph/plugins/roll';
import { scramble } from 'torph/plugins/scramble';
import { shatter } from 'torph/plugins/shatter';
import { slot } from 'torph/plugins/slot';
import { smoke } from 'torph/plugins/smoke';
import { squash } from 'torph/plugins/squash';
import { stamp } from 'torph/plugins/stamp';
import { typewriter } from 'torph/plugins/typewriter';
import { wave } from 'torph/plugins/wave';
import type { ComponentProps } from 'react';
import type { TextMorph } from 'torph/react';

/** torph's blur and wave bring their own spring, and a spring ignores
 *  `duration`: the same spring, retimed to settle in `ms`. `damping` is the
 *  damping ratio; at exactly 1 torph divides by zero and nothing moves. */
const springOver = (damping: number, radians: number) => (ms: number) => {
  const w = radians / (ms / 1000);
  return { stiffness: w * w, damping: 2 * damping * w };
};
const blurSpring = springOver(1.001, 9.23);
const waveSpring = springOver(0.39, 17.9);

export type Plugins = NonNullable<ComponentProps<typeof TextMorph>['plugins']>;

export const TORPH: {
  name: string;
  plugins: Plugins;
  /** for a look on its own spring, so the duration setting still counts */
  spring?: (ms: number) => { stiffness: number; damping: number };
}[] = [
  { name: 'Classic', plugins: [classic()] },
  { name: 'Blur', plugins: [blur()], spring: blurSpring },
  { name: 'Roll', plugins: [roll()] },
  { name: 'Slot', plugins: [slot()] },
  { name: 'Mask', plugins: [mask()] },
  { name: 'Squash', plugins: [squash()] },
  { name: 'Wave', plugins: [wave()], spring: waveSpring },
  { name: 'Inflate', plugins: [inflate()] },
  { name: 'Stamp', plugins: [stamp()] },
  { name: 'Scramble', plugins: [scramble()] },
  { name: 'Split flap', plugins: [flap()] },
  { name: 'Typewriter', plugins: [typewriter()] },
  { name: 'Glitch', plugins: [glitch()] },
  { name: 'Neon', plugins: [neon({ color: 'var(--mint-500)' })] },
  { name: 'Shatter', plugins: [shatter()] },
  { name: 'Smoke', plugins: [smoke()] },
];

export type LinkKey = 'linkedin' | 'arena' | 'about';

/* U+FE0E asks for the plain text drawing of a symbol, not its emoji */
export const SIGNS: { name: string; signs: Record<LinkKey, string> }[] = [
  { name: 'Emoji', signs: { linkedin: '💼', arena: '🪴', about: '👋' } },
  { name: 'Hands', signs: { linkedin: '🤝', arena: '👉', about: '🫶' } },
  { name: 'Symbols', signs: { linkedin: '↗\uFE0E', arena: '✳\uFE0E', about: '☺\uFE0E' } },
  { name: 'Faces', signs: { linkedin: '•ᴗ•', arena: '◕‿◕', about: '˘ᵕ˘' } },
];

/** Short enough to stay about as wide as the name, so nothing runs into the next link. */
export const LINES: Record<LinkKey, string> = { linkedin: 'Hire me', arena: 'Digs', about: 'Hi' };

/** The three directions, on one axis: what the hover says. */
export type Direction = 'mark' | 'tail' | 'voice';

export function hoverText(direction: Direction, key: LinkKey, name: string, set: number): string {
  const sign = SIGNS[set].signs[key];
  if (direction === 'mark') return sign;
  if (direction === 'tail') return `${name} ${sign}`;
  return `${LINES[key]} ${sign}`;
}
