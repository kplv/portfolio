'use client';

/* The plush-jungle registry. One entry per component under work;
   one frame per state worth looking at. Add a frame here whenever a
   component gains a variant — /plush-jungle is where it gets judged.
   Dev only: the route 404s in production. */

import type { CSSProperties, ReactNode } from 'react';
import { getAccentSolid, projects } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { buildPhoneMask, type PhoneMaskStyle } from '@/components/project-card/phone-mask';
import { ProjectList as ProjectCardList } from '@/components/project-list';
import { ProjectMediaBlock } from '@/components/project/media-block';
import { DEFAULT_BOUNCE, type GalleryBounce } from '@/components/project/media-gallery';
import { NextProjects } from '@/components/project/next-projects';
import { EDITIONS } from '@/components/foil-card';
import {
  IMAGE_LOOK,
  LIST_FRAMING,
  ProjectGallery,
  ProjectList,
  ProjectPile,
  ProjectRing,
  ProjectSheet,
  ProjectStack,
} from '@/components/project-stack';
import { SAMPLE_ITEMS, SpringGallery } from '@/prototypes/gallery';
import { breakHomeProjects } from './break-home-projects';
import { pictureLoading } from './picture-loading';
import { socialLinkMorph } from './social-link-morph';

export interface CanvasControl {
  /** `switch` is an on/off (value 0 or 1), `select` picks one of `options`
   *  (value is its index); the default is a stepper */
  kind?: 'switch' | 'select';
  options?: string[];
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
}

export interface CanvasFrame {
  label: string;
  width: number;
  height: number;
  /** No border or glass around the frame, for a component that should sit on the page as it will. */
  bare?: boolean;
  /** The few settings that matter most for this state, as sliders under the frame. */
  controls?: CanvasControl[];
  render: (values: Record<string, number>) => ReactNode;
}

export interface CanvasEntry {
  id: string;
  title: string;
  note?: string;
  /** Rendered once, invisibly, in both views: a home for shared DialKit panels. */
  mount?: () => ReactNode;
  frames: CanvasFrame[];
}

const ctl = (
  key: string,
  label: string,
  min: number,
  max: number,
  step: number,
  value: number,
): CanvasControl => ({ key, label, min, max, step, value });

const trade = projects.find((p) => p.slug === 'trade-republic')!;
const homeProjects = projects.filter((p) => !p.hidden);

/** The home pile at one width, with its dials. Card height 0 = 2.2 lines of text. */
/** The sideways pile at one width, with its dials. */
const acrossFrame = (
  label: string,
  width: number,
  height: number,
  defaultIndex = 0,
): CanvasFrame => ({
  label,
  width,
  height,
  bare: true,
  controls: [
    ctl('width', 'Pile width (px)', 200, 600, 4, 420),
    ctl('step', 'Step across (share of a card)', 0.2, 1, 0.01, 0.5),
    ctl('tilt', 'Lean (0 straight, 1 as designed)', 0, 2, 0.1, 1),
    ctl('lift', 'Rise (px)', 0, 32, 1, 14),
    ctl('float', 'Float (scale of the card in focus)', 1, 1.3, 0.01, 1.1),
    ctl('straighten', 'Straighten (share of lean lost)', 0, 1, 0.05, 0.7),
    ctl('period', 'New image every (s)', 2, 15, 1, 5),
    ctl('zoomMin', 'Zoom, least (x cover)', 1, 5, 0.1, 2.4),
    ctl('zoomMax', 'Zoom, most (x cover)', 1, 5, 0.1, 3.2),
    ctl('edition', 'Edition (0 foil, 1 holo, 2 plate)', 0, 2, 1, 2),
    ctl('intensity', 'Edition strength (0 = plain image)', 0, 1.5, 0.05, IMAGE_LOOK.intensity),
  ],
  render: (v) => (
    <ProjectPile
      projects={homeProjects}
      direction="across"
      defaultIndex={defaultIndex}
      width={v.width}
      step={v.step}
      tilt={v.tilt}
      lift={v.lift}
      float={v.float}
      straighten={v.straighten}
      period={v.period * 1000}
      zoom={[Math.min(v.zoomMin, v.zoomMax), Math.max(v.zoomMin, v.zoomMax)]}
      look={{ ...IMAGE_LOOK, edition: EDITIONS[v.edition], intensity: v.intensity }}
      onProjectClick={() => {}}
      style={{ padding: '24px 32px' }}
    />
  ),
});

/** The pile going down, at one width, with its dials. */
const pileFrame = (
  label: string,
  width: number,
  height: number,
  defaultIndex = 0,
): CanvasFrame => ({
  label,
  width,
  height,
  bare: true,
  controls: [
    ctl('cardHeight', 'Card height (px, 0 = 2.2 lines)', 0, 200, 4, 0),
    ctl('step', 'Step down (share of a card)', 0.15, 1, 0.01, 0.32),
    ctl('tilt', 'Lean (0 straight, 1 as designed)', 0, 2, 0.1, 1),
    ctl('slide', 'Slide out (share of a card)', 0, 1, 0.05, 0.45),
  ],
  render: (v) => (
    <ProjectPile
      projects={homeProjects}
      direction="down"
      face="foil"
      defaultIndex={defaultIndex}
      cardHeight={v.cardHeight || undefined}
      step={v.step}
      tilt={v.tilt}
      slide={v.slide}
      onProjectClick={() => {}}
      style={{ padding: '24px 32px' }}
    />
  ),
});

/** The home list at one width, with its dials. Card height 0 = two lines of text. */
const listFrame = (label: string, width: number, height: number): CanvasFrame => ({
  label,
  width,
  height,
  bare: true,
  controls: [
    ctl('cardHeight', 'Card height (px, 0 = two lines)', 0, 200, 4, 0),
    ctl('phoneW', 'Phone width (share of card)', 0.3, 1.2, 0.02, LIST_FRAMING.phoneW),
    ctl('phoneY', 'Phone top (share of card)', -0.4, 0.4, 0.02, LIST_FRAMING.phoneY),
  ],
  render: (v) => (
    <ProjectList
      projects={homeProjects}
      cardHeight={v.cardHeight || undefined}
      framing={{ phoneW: v.phoneW, phoneX: 0, phoneY: v.phoneY }}
      onProjectClick={() => {}}
      style={{ padding: '24px 32px' }}
    />
  ),
});

/** The home stack at one size, with its dials. */
const stackFrame = (
  label: string,
  width: number,
  height: number,
  opts: { cardWidth: number; defaultIndex?: number },
): CanvasFrame => ({
  label,
  width,
  height,
  bare: true,
  controls: [
    ctl('cardWidth', 'Card width (px)', 100, 240, 4, opts.cardWidth),
    ctl('step', 'Step (share of a card)', 0.3, 1, 0.05, 0.55),
    ctl('tilt', 'Tilt (deg)', -8, 8, 0.5, -2),
    ctl('fan', 'Fan (deg)', 0, 12, 0.5, 4),
    ctl('lift', 'Lift (px)', 0, 32, 1, 12),
  ],
  render: (v) => (
    <ProjectStack
      projects={homeProjects}
      defaultIndex={opts.defaultIndex}
      cardWidth={v.cardWidth}
      step={v.step}
      tilt={v.tilt}
      fan={v.fan}
      lift={v.lift}
      onProjectClick={() => {}}
      style={{ padding: '24px 32px' }}
    />
  ),
});

/** The real project media block, with the Trade Republic accent. */
function MediaBlockDemo({ count, bounce }: { count: number; bounce?: GalleryBounce }) {
  const accent = useResolvedProjectAccent(trade);
  return (
    <ProjectMediaBlock
      media={SAMPLE_ITEMS.slice(0, count)}
      accent={accent}
      accentSolid={getAccentSolid(accent)}
      bounce={bounce}
    />
  );
}

/** The real media block at one width. */
const mediaFrame = (label: string, width: number, height: number, count: number): CanvasFrame => ({
  label,
  width,
  height,
  bare: true,
  render: () => <MediaBlockDemo count={count} />,
});

/** a fade style made of cells, not a plain gradient */
const isDrawn = (style: PhoneMaskStyle) => style !== 'smooth' && style !== 'eased';

/** The home page's cards at one width, in one of the fade styles. */
const cardListFrame = (
  label: string,
  width: number,
  height: number,
  style: PhoneMaskStyle = 'eased',
): CanvasFrame => ({
  label,
  width,
  height,
  controls: [
    ctl('start', 'Fade starts at (%)', 30, 100, 2, isDrawn(style) ? 66 : style === 'eased' ? 84 : 70),
    ctl('end', 'Fade ends at (%)', 60, 100, 2, isDrawn(style) ? 98 : 100),
    ...(isDrawn(style) ? [ctl('cell', 'Cell size (px)', 6, 40, 1, 16)] : []),
  ],
  render: (v) => (
    <div style={{ '--phone-mask': buildPhoneMask(style, v.start, v.end, v.cell ?? 16) } as CSSProperties}>
      <ProjectCardList projects={homeProjects} />
    </div>
  ),
});

/** The shortest gallery, so an end is one click away, with the bounce's settings. */
const bounceFrame = (label: string, width: number, height: number): CanvasFrame => ({
  label,
  width,
  height,
  bare: true,
  controls: [
    ctl('distance', 'Bounce distance (px)', 0, 48, 2, DEFAULT_BOUNCE.distance),
    ctl('outMs', 'Push out (ms)', 40, 300, 10, DEFAULT_BOUNCE.outMs),
    ctl('backMs', 'Spring back (ms)', 100, 700, 20, DEFAULT_BOUNCE.backMs),
  ],
  render: (v) => (
    <MediaBlockDemo
      count={2}
      bounce={{ distance: v.distance, outMs: v.outMs, backMs: v.backMs }}
    />
  ),
});

/** The gallery on a screen only `screen` px tall: the picture narrows to fit it. */
const shortScreenFrame = (label: string, width: number, screen: number): CanvasFrame => ({
  label,
  width,
  height: screen,
  controls: [ctl('screen', 'Screen height (px)', 320, 900, 4, screen)],
  render: (v) => (
    <div
      style={
        {
          '--media-fit-height': `${v.screen}px`,
          display: 'flex',
          flexDirection: 'column',
        } as CSSProperties
      }
    >
      <MediaBlockDemo count={4} />
    </div>
  ),
});

/** The end of a case, for one project: the other projects as the home cards. */
const endFrame = (label: string, slug: string, width: number, height: number): CanvasFrame => ({
  label,
  width,
  height,
  bare: true,
  render: () => <NextProjects project={projects.find((p) => p.slug === slug)!} onProjectClick={() => {}} />,
});

/** The spring gallery, at one width, with its dials. Phone width gets a
 *  smaller gap so the next picture still peeks in. */
const springFrame = (label: string, width: number, height: number, gap: number): CanvasFrame => ({
  label,
  width,
  height,
  bare: true,
  controls: [
    ctl('height', 'Picture height (% of width)', 60, 85, 1, 75),
    ctl('gap', 'Gap (px)', 0, 64, 2, gap),
    ctl('dim', 'Side pictures sit back', 0, 1, 0.05, 0.6),
    ctl('bounce', 'Spring bounce', 0, 0.5, 0.05, 0.15),
    ctl('zone', 'Click edge (%)', 5, 40, 1, 25),
    ctl('radius', 'Corner radius (px)', 0, 32, 1, 2),
  ],
  render: (v) => (
    <SpringGallery
      width={80}
      height={v.height}
      gap={v.gap}
      dim={v.dim}
      bounce={v.bounce}
      zone={v.zone}
      radius={v.radius}
    />
  ),
});

export const canvasEntries: CanvasEntry[] = [
  socialLinkMorph,
  pictureLoading,
  breakHomeProjects,
  {
    id: 'project-card-list',
    title: 'Home projects — the usual cards',
    note: 'What the home page shows now. The bottom of each phone fades into the page, a short eased fade by default; the other frames are the earlier soft fade and spicier styles to compare. 100 for the start is a hard cut, as before.',
    frames: [
      cardListFrame('Two columns — subtle (default)', 960, 520),
      cardListFrame('Phone', 375, 812),
      cardListFrame('Soft — longer, the earlier default', 960, 520, 'smooth'),
      cardListFrame('Pixel dissolve', 960, 520, 'pixels'),
      cardListFrame('Soft pixels — scattered, see-through', 960, 520, 'softPixels'),
      cardListFrame('Pixel dither — regular pattern', 960, 520, 'dither'),
      cardListFrame('Pixel drip — columns of different depth', 960, 520, 'drip'),
      cardListFrame('Halftone dots', 960, 520, 'dots'),
      cardListFrame('Blinds', 960, 520, 'lines'),
    ],
  },
  {
    id: 'project-pile-across',
    title: 'Home projects — the pile, across',
    note: 'The home page projects on a desktop and tablet: three square cards overlapping left to right in 420px, each leaning its own way, the first on top, and under them one line, as wide as the intro text. Each card shows a random image from its project (never a video), zoomed 2.4–3.2x past covering the card on a random spot so a piece of the interface reads up close, under the home ring\'s Balatro edition (the foil plate, with holographic light under the pointer), and fades to another every 5s, the cards a beat apart; nothing changes while someone is pointing at, touching or tabbing through the pile, or if they asked for reduced motion. Ostrom\'s line shows until someone points at another card, which floats up on the about page\'s spring (as its avatar and CV tiles do: 1.1x, most of its lean gone), comes to the front, and swaps the line; the others stack by how far they are from it, so every card keeps a piece showing to point at. The line is as tall as the longest project\'s and a short one sits right under the cards, so swapping never moves anything. Click a card or the line to open the project (does nothing here); on a touch screen the first tap picks a card, the second opens it.',
    frames: [
      acrossFrame('Default — Ostrom in focus, the home column', 792, 440),
      acrossFrame('Trade Republic in focus — the longest line', 792, 440, 1),
      acrossFrame('Narrow — tablet column', 560, 480),
    ],
  },
  {
    id: 'project-pile',
    title: 'Home projects — the pile, down (previous direction)',
    note: 'Kept for comparison, off the home page since the pile went across. Small 9:16 cards one below the other, each leaning its own way, the first on top, the pile a little taller than the line beside it. Only one line shows: Ostrom\'s until someone points at another card, which slides toward the line and swaps it. The line is as tall as the longest project\'s, so swapping never moves anything. Click a card or the line to open the project (does nothing here); on a touch screen the first tap picks a card, the second opens it.',
    frames: [
      pileFrame('Default — Ostrom in focus', 660, 260),
      pileFrame('Trade Republic in focus — the longest line', 660, 260, 1),
      pileFrame('Narrow — tablet column', 480, 300),
    ],
  },
  {
    id: 'project-list',
    title: 'Home projects — the list (earlier direction)',
    note: 'Kept for comparison, off the home page since the pile. All the projects at once: one row each, a 4:3 card as tall as two lines of the text beside it, and the project\'s line (the name in its colour, then what it was). Pointing at a row sets the others back. Click opens the project (does nothing here). The card is the home card\'s foil face with the phone framed for 4:3.',
    frames: [
      listFrame('Default — the home column', 660, 380),
      listFrame('Narrow — tablet column', 480, 440),
    ],
  },
  {
    id: 'project-stack',
    title: 'Home projects — the stack (earlier direction)',
    note: 'Kept for comparison, off the home page since the list. The home page projects on a desktop: one line, and under it the cards overlapped in a fan, the first on top, in the bottom-left. The line is above the cards so a pointer or finger on them never covers it. Pointing at a card lifts it and swaps the line to that project, its name in the project colour; leaving keeps the last one. The line is as tall as the longest project\'s and a short one sits on the cards, so swapping never moves anything. Click opens the project (does nothing here). On a touch screen the first tap lifts a card, the second opens it.',
    frames: [
      stackFrame('Default — Ostrom in focus', 720, 520, { cardWidth: 184 }),
      stackFrame('Trade Republic in focus — the longest line', 720, 520, { cardWidth: 184, defaultIndex: 1 }),
      stackFrame('Short screen — the smallest cards', 560, 420, { cardWidth: 120, defaultIndex: 2 }),
    ],
  },
  {
    id: 'project-ring',
    title: 'Home projects — phone',
    note: 'On a phone the home page shows the floating cards from the end of a project page (the home carousel, foil faces and all), with the project\'s line above them, where a thumb on the cards never covers it. The line follows the front card as the ring turns. Swipe to turn it; tap a card to open it (does nothing here).',
    frames: [
      {
        label: 'Phone width',
        width: 390,
        height: 520,
        bare: true,
        render: () => (
          <ProjectRing
            projects={homeProjects}
            onProjectClick={() => {}}
            style={{ height: '100%', padding: '16px' }}
          />
        ),
      },
    ],
  },
  {
    id: 'project-sheet',
    title: 'Home projects — phone, button and sheet (previous direction)',
    note: 'Kept for comparison, off the home page since the ring. On a phone the home page showed a small heading and a Projects button (the Go Back button\'s style) under the text; the button opens a sheet (Vaul) with the same cards in a sideways snap gallery, the first one left-aligned and the next peeking in. The line above the cards follows the one in view. Tapping a card closes the sheet and opens the project. The sheet itself covers the screen, so here the button and the sheet\'s gallery are shown apart: press the button to try the real sheet.',
    frames: [
      {
        label: 'The heading and button — press it for the real sheet',
        width: 390,
        height: 240,
        bare: true,
        render: () => (
          <ProjectSheet
            projects={homeProjects}
            onProjectClick={() => {}}
            style={{ height: '100%' }}
          />
        ),
      },
      {
        label: 'Inside the sheet — the gallery, phone width',
        width: 390,
        height: 560,
        bare: true,
        render: () => <ProjectGallery projects={homeProjects} />,
      },
    ],
  },
  {
    id: 'media-block',
    title: 'Project media — gallery',
    note: 'The real project media block, now a sideways gallery (the tuned A · Snap): swipe sideways on a trackpad or finger, click the left or right edge on a desktop, or use the arrows under it. It does not wrap: an arrow or edge click past the first or last picture bounces. Four images and two videos. Only pictures near the one in view load, and a video plays only while it is in view. Pictures have a 2px corner.',
    frames: [
      mediaFrame('Gallery — four images and two videos', 960, 900, 6),
      mediaFrame('Gallery — phone width', 390, 760, 6),
      bounceFrame('Gallery — two pictures, with the end bounce settings', 960, 900),
      mediaFrame('A single picture, no gallery', 960, 760, 1),
      shortScreenFrame('Short screen — a foldable on its side', 922, 412),
    ],
  },
  {
    id: 'next-projects',
    title: 'Project end — the other projects',
    note: 'The end of a case: the same floating cards as the home page (the foil face, the drift, the press), with the home page\'s line under them (the name in its colour and what it was), made of the projects that are not this one. It is the home carousel itself, so swiping or clicking works the same. Clicking a card does nothing here.',
    frames: [
      endFrame('Ostrom ends with Trade Republic and Sber Devices', 'ostrom', 960, 560),
      endFrame('Trade Republic ends with Sber Devices and Ostrom', 'trade-republic', 960, 560),
      endFrame('Phone width', 'ostrom', 390, 460),
    ],
  },
  {
    id: 'gallery',
    title: 'Project gallery — spring, kept for comparison',
    note: 'C · Spring, our own physics, one picture per swipe. Kept next to the real gallery until it is decided whether it stays.',
    frames: [
      springFrame('C · Spring — our own physics, one picture per swipe, rubber at the ends', 960, 940, 44),
      springFrame('C · Spring — phone width, swipe with a finger', 390, 760, 16),
    ],
  },
];
