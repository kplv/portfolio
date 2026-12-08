'use client';

/* Prototype: social links whose label morphs on hover (torph 0.2). Shown on
   /plush-jungle only; the winner moves to src/components and this goes. */

import { ArenaIcon } from '@/components/icons/arena-icon';
import { LinkedInIcon } from '@/components/icons/linkedin-icon';
import { SocialLink } from '@/components/social-link/social-link';
import { SocialLinkList } from '@/components/social-link-list/social-link-list';
import { MorphLabel } from './morph-label';
import { TORPH, hoverText, type Direction, type LinkKey } from './presets';
import styles from './social-link-proto.module.css';

export { SIGNS, TORPH, type Direction } from './presets';

const LINKS: { key: LinkKey; name: string; href: string; icon?: React.ReactNode }[] = [
  { key: 'linkedin', name: 'LinkedIn', href: 'https://www.linkedin.com/in/deniskplv/', icon: <LinkedInIcon /> },
  { key: 'arena', name: 'Are.na', href: 'https://www.are.na/denis-kopylov/channels', icon: <ArenaIcon /> },
  { key: 'about', name: 'About', href: '/about' },
];

interface Settings {
  direction: Direction;
  signs: number;
  duration: number;
  held: boolean;
}

function Link({
  link,
  direction,
  signs,
  torph,
  duration,
  held,
}: Settings & { link: (typeof LINKS)[number]; torph: number }) {
  return (
    <SocialLink
      href={link.href}
      icon={link.icon}
      text={
        <MorphLabel
          name={link.name}
          hover={hoverText(direction, link.key, link.name, signs)}
          torph={torph}
          duration={duration}
          held={held}
        />
      }
    />
  );
}

/** a click would leave the jungle, so it does nothing here */
const stay = (e: React.MouseEvent) => e.preventDefault();

/** The home page's three links, in one direction. */
export function MorphLinkRow(props: Settings & { torph: number }) {
  return (
    <div className={styles.row} data-direction={props.direction} onClickCapture={stay}>
      <SocialLinkList>
        {LINKS.map((link) => (
          <Link key={link.key} link={link} {...props} />
        ))}
      </SocialLinkList>
    </div>
  );
}

/** One link per torph preset, to hover them side by side. */
export function TorphSampler(props: Settings) {
  return (
    <div className={styles.sampler} onClickCapture={stay}>
      {TORPH.map((preset, i) => (
        <div key={preset.name} className={styles.sample}>
          <Link link={LINKS[0]} torph={i} {...props} />
          <span className={styles.name}>{preset.name}</span>
        </div>
      ))}
    </div>
  );
}
