'use client';

/* The home page's three links, whose names morph on hover (torph 0.2): into
   a line about each (Copy) on the home page, into anything SIGNS has on /canvas,
   where every setting can be tried. */

import { useMemo } from 'react';
import { ARENA_PATH, ArenaIcon } from '@/components/icons/arena-icon';
import { LINKEDIN_PATH, LinkedInIcon } from '@/components/icons/linkedin-icon';
import { SocialLink } from '../social-link';
import { COLOURS } from './colours';
import { MorphLabel, type EmojiMask, type Highlight, type HighlightSpring } from './morph-label';
import { MORPHS } from './morphs';
import { LINK_PACKS, SIGNS, setFor, type LinkKey } from './signs';
import { FLOW_SPEEDS, GROW_EASES } from './constants';
import { HOME_VALUES, type LinksValues } from './home-links';
import styles from './morph.module.css';

export { COLOURS } from './colours';
export { MORPHS } from './morphs';
export { SIGNS } from './signs';
export { FLOW_SPEEDS, GROW_EASES } from './constants';
export { HOME_LINKS, HOME_VALUES, type LinksValues } from './home-links';

/** An icon that takes the hover colour of its label, flowing with it: a copy
 *  of its shape over it, painted as the words are (an SVG fill cannot take a
 *  CSS gradient). The label sets the colour on the link. */
function Painted({ path, children }: { path: string; children: React.ReactNode }) {
  const shape = `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><path d="${path}"/></svg>`,
  )}")`;
  return (
    <span className={styles.icon}>
      {children}
      <span className={styles.iconPaint} style={{ '--shape': shape } as React.CSSProperties} />
    </span>
  );
}

const LINKS: { key: LinkKey; name: string; href: string; icon?: React.ReactNode }[] = [
  {
    key: 'linkedin',
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/deniskplv/',
    icon: (
      <Painted path={LINKEDIN_PATH}>
        <LinkedInIcon />
      </Painted>
    ),
  },
  {
    key: 'arena',
    name: 'Are.na',
    href: 'https://www.are.na/denis-kopylov/channels',
    icon: (
      <Painted path={ARENA_PATH}>
        <ArenaIcon />
      </Painted>
    ),
  },
  { key: 'about', name: 'About', href: '/about' },
];

export interface MorphSettings {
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
  /** the names change only while this media query matches */
  media?: string;
  /** a hovered link widens to its line, the ones after it moving along */
  grow?: boolean;
  /** how long that takes, ms (the morph's duration if not given) */
  growMs?: number;
  /** its easing, any CSS timing function (a strong ease-out if not given) */
  growEase?: string;
  /** px between the links, if not the list's own (dials only) */
  gap?: number;
  /** the chance, 0 to 1, that a hover shows a few emoji instead */
  surprise?: number;
  /** where a surprise's emoji come from: the hovered link's own themes, or
   *  any emoji pack */
  surpriseFrom?: 'link' | 'any';
  /** surprises each link has per visit */
  surpriseLimit?: number;
}


/** the panel's values (home-links.ts) as the links' settings */
export function settingsFrom(v: LinksValues): MorphSettings {
  return {
    morph: Math.max(0, MORPHS.findIndex((m) => m.name === v.change)),
    signs: Math.max(0, SIGNS.findIndex((s) => s.name === v.signs)),
    colours: COLOURS.reduce((all, c, i) => (v.colours[c.name] ? all | (1 << i) : all), 0),
    duration: v.morphMs,
    flow: v.flow,
    flowMs: FLOW_SPEEDS.find((s) => s.name === v.flowSpeed)?.ms ?? 6500,
    mask: 'off',
    highlight: 'off',
    spring: 'springy',
    held: false,
    // a mouse: touch keeps the plain names, and the row never has to make room
    media: '(hover: hover) and (pointer: fine)',
    grow: v.room.makeRoom,
    growMs: v.room.roomMs,
    growEase: GROW_EASES.find((e) => e.name === v.room.easing)?.value,
    // the list's own unless moved off it, so phones keep their smaller gap
    gap: v.room.gap === 32 ? undefined : v.room.gap,
    surprise: v.emojiChance,
    surpriseFrom: v.emojiFrom === 'Any pack' ? 'any' : 'link',
    surpriseLimit: v.emojiTimes,
  };
}

/** The home page's links, as home-links.ts has them. */
export const HOME_MORPH: MorphSettings = settingsFrom(HOME_VALUES);

/** The three links of the home page, each with the hover morph; no wrapper,
 *  so they sit in the list they are given. */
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
  media,
  grow,
  growMs,
  growEase,
  surprise,
  surpriseFrom = 'link',
  surpriseLimit,
}: MorphSettings) {
  const fills = useMemo(
    () => COLOURS.filter((_, i) => colours & (1 << i)).map((c) => c.fill),
    [colours],
  );
  return (
    <>
      {LINKS.map(({ key, name, href, icon }) => (
        <SocialLink
          key={key}
          href={href}
          icon={icon}
          // the morph is the hover: the icon and words stay at full strength
          fade={false}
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
              media={media}
              grow={grow}
              growMs={growMs}
              growEase={growEase}
              surprise={surprise}
              surprisePacks={surpriseFrom === 'link' ? LINK_PACKS[key] : undefined}
              surpriseLimit={surpriseLimit}
            />
          }
        />
      ))}
    </>
  );
}

/** spaced for the lines: the home list's class, and the canvas row's */
export const MORPH_ROW = styles.row;
