'use client';

import type { ComponentProps } from 'react';
import { blur } from 'torph/plugins/blur';
import { TextMorph } from 'torph/react';

const MS = 200;

/* blur runs on its own spring, which ignores `duration`: the same spring,
   retimed to settle in `MS` (at a damping ratio of exactly 1 torph divides by zero) */
const w = 9.23 / (MS / 1000);
const SPRING = { stiffness: w * w, damping: 2 * 1.001 * w };

/* torph's looks are built on `classic`, whose number handling takes digits for
   itself and would only slide them. Without it a digit is a letter like any
   other, and the blur gets to move it. */
type Plugin = NonNullable<ComponentProps<typeof TextMorph>['plugins']>[number];
const asLetters = (plugin: Plugin): Plugin => ({
  ...plugin,
  claim: undefined,
  segment: undefined,
  token: undefined,
  affinity: undefined,
  touches: undefined,
  kinds: plugin.kinds?.text ? { text: plugin.kinds.text } : {},
});

const PLUGINS = [asLetters(blur())];

/** The number of the picture in view: the old one blurs away upwards as the new
 *  one rises into focus. With reduced motion it swaps at once. */
export function Counter({ value }: { value: number }) {
  return (
    <TextMorph as="span" duration={MS} ease={SPRING} plugins={PLUGINS}>
      {String(value)}
    </TextMorph>
  );
}
