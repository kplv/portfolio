/* The home links' settings, as the Links panel shows them (dev-dials/
   links-dials.tsx). Plain values, so DialKit's Save changes can write a tuned
   version straight back here; the home page reads its defaults from here too
   (HOME_MORPH). v3 from the panel, 10 December 2026. */

import type { DialConfig } from 'dialkit';
import { COLOURS } from './colours';
import { FLOW_SPEEDS, GROW_EASES } from './constants';
import { MORPHS } from './morphs';
import { SIGNS } from './signs';

const options = (names: string[]) => names.map((n) => ({ value: n, label: n }));

export const HOME_LINKS = {
  // how the name changes: every torph preset (Smoke is the cloud one)
  change: { type: 'select' as const, options: options(MORPHS.map((m) => m.name)), default: 'Glitch' },
  signs: { type: 'select' as const, options: options(SIGNS.map((s) => s.name)), default: 'Blocks' },
  morphMs: [180, 60, 800, 20],
  // the chance a hover shows 3 to 5 emoji from any pack instead
  emojiChance: [0.3, 0, 1, 0.05],
  // how many times each link can surprise per visit: then only its signs
  emojiTimes: [2, 1, 10, 1],
  // from the hovered link's own themes (work, pictures, rides…), or any pack
  emojiFrom: {
    type: 'select' as const,
    options: options(["The link's packs", 'Any pack']),
    default: "The link's packs",
  },
  colours: {
    _collapsed: true,
    Accent: false,
    Foil: false,
    Holographic: false,
    Polychrome: true,
    Negative: true,
    'Gold seal': false,
    'Red deck': false,
    'Blue chips': true,
    Mult: true,
    Tarot: false,
    Spectral: true,
    'Lucky card': true,
  },
  flow: true,
  flowSpeed: { type: 'select' as const, options: options(FLOW_SPEEDS.map((s) => s.name)), default: 'Medium' },
  room: {
    makeRoom: true,
    roomMs: [200, 0, 800, 20],
    easing: { type: 'select' as const, options: options(GROW_EASES.map((e) => e.name)), default: 'Ease in out' },
    gap: [32, 8, 48, 4],
  },
  reset: { type: 'action' as const, label: 'Home default' },
} satisfies DialConfig;

/** the panel's values, as DialKit hands them back */
export interface LinksValues {
  change: string;
  signs: string;
  morphMs: number;
  emojiChance: number;
  emojiFrom: string;
  emojiTimes: number;
  colours: Record<string, boolean>;
  flow: boolean;
  flowSpeed: string;
  room: { makeRoom: boolean; roomMs: number; easing: string; gap: number };
}

/** the values the panel starts from */
export const HOME_VALUES: LinksValues = {
  change: HOME_LINKS.change.default,
  signs: HOME_LINKS.signs.default,
  morphMs: HOME_LINKS.morphMs[0],
  emojiChance: HOME_LINKS.emojiChance[0],
  emojiFrom: HOME_LINKS.emojiFrom.default,
  emojiTimes: HOME_LINKS.emojiTimes[0],
  colours: Object.fromEntries(COLOURS.map((c) => [c.name, Boolean((HOME_LINKS.colours as Record<string, unknown>)[c.name])])),
  flow: HOME_LINKS.flow,
  flowSpeed: HOME_LINKS.flowSpeed.default,
  room: {
    makeRoom: HOME_LINKS.room.makeRoom,
    roomMs: HOME_LINKS.room.roomMs[0],
    easing: HOME_LINKS.room.easing.default,
    gap: HOME_LINKS.room.gap[0],
  },
};
