'use client';

/* Prototype: a social link whose name morphs into symbols on hover (torph 0.2).
   Shown on /canvas only; once approved it moves to src/components and this goes. */

import { useMemo } from 'react';
import { ArenaIcon } from '@/components/icons/arena-icon';
import { LinkedInIcon } from '@/components/icons/linkedin-icon';
import { SocialLink } from '@/components/social-link/social-link';
import { COLOURS } from './colours';
import { MorphLabel, type EmojiMask, type Highlight, type HighlightSpring } from './morph-label';
import { MORPHS } from './morphs';
import { setFor, type LinkKey } from './signs';
import styles from './social-link-proto.module.css';

export { COLOURS } from './colours';
export { MORPHS } from './morphs';
export { SIGNS } from './signs';

const LINKS: { key: LinkKey; name: string; href: string; icon?: React.ReactNode }[] = [
  {
    key: 'linkedin',
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/deniskplv/',
    icon: <LinkedInIcon />,
  },
  {
    key: 'arena',
    name: 'Are.na',
    href: 'https://www.are.na/denis-kopylov/channels',
    icon: <ArenaIcon />,
  },
  { key: 'about', name: 'About', href: '/about' },
];

/** The three links of the home page, each with the hover morph. */
export function MorphLinks({
  morph,
  signs,
  colours,
  duration,
  flow,
  flowMs,
  mask,
  highlight,
  spring,
  held,
}: {
  /** index into MORPHS */
  morph: number;
  /** index into SIGNS */
  signs: number;
  /** the COLOURS a hover may take, as bits: bit i is COLOURS[i] */
  colours: number;
  duration: number;
  flow: boolean;
  flowMs: number;
  mask: EmojiMask;
  highlight: Highlight;
  spring: HighlightSpring;
  held: boolean;
}) {
  const fills = useMemo(
    () => COLOURS.filter((_, i) => colours & (1 << i)).map((c) => c.fill),
    [colours],
  );
  return (
    // a click would leave the canvas, so it does nothing here
    <div className={styles.row} onClickCapture={(e) => e.preventDefault()}>
      {LINKS.map(({ key, name, href, icon }) => (
        <SocialLink
          key={key}
          href={href}
          icon={icon}
          text={
            <MorphLabel
              name={name}
              signs={setFor(signs, key)}
              morph={MORPHS[morph]}
              duration={duration}
              fills={fills}
              flow={flow}
              flowMs={flowMs}
              mask={mask}
              highlight={highlight}
              spring={spring}
              held={held}
            />
          }
        />
      ))}
    </div>
  );
}
