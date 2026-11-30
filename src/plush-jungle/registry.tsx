'use client';

/* The plush-jungle registry. One entry per component under work;
   one frame per state worth looking at. Add a frame here whenever a
   component gains a variant — /plush-jungle is where it gets judged.
   Dev only: the route 404s in production. */

import type { ReactNode } from 'react';
import { getAccentSolid, projects } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { ProjectMediaBlock } from '@/components/project/media-block';
import { NextProjects } from '@/components/project/next-projects';
import { SAMPLE_ITEMS, SpringGallery } from '@/prototypes/gallery';

export interface CanvasControl {
  /** `switch` is an on/off (value 0 or 1); the default is a stepper */
  kind?: 'switch';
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

/** The real project media block, with the Trade Republic accent. */
function MediaBlockDemo({ count }: { count: number }) {
  const accent = useResolvedProjectAccent(trade);
  return (
    <ProjectMediaBlock
      media={SAMPLE_ITEMS.slice(0, count)}
      accent={accent}
      accentSolid={getAccentSolid(accent)}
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
  {
    id: 'media-block',
    title: 'Project media — gallery',
    note: 'The real project media block, now a sideways gallery (the tuned A · Snap): swipe sideways on a trackpad or finger, click the left or right edge on a desktop, or use the arrows under it. Four images and two videos. Only pictures near the one in view load, and a video plays only while it is in view. Pictures have a 2px corner.',
    frames: [
      mediaFrame('Gallery — four images and two videos', 960, 900, 6),
      mediaFrame('Gallery — phone width', 390, 760, 6),
      mediaFrame('Gallery — two pictures, the shortest', 960, 900, 2),
      mediaFrame('A single picture, no gallery', 960, 760, 1),
    ],
  },
  {
    id: 'next-projects',
    title: 'Project end — the other projects',
    note: 'The end of a case: the same floating cards as the home page (the foil face, the drift, the press, the name under them), made of the projects that are not this one. It is the home carousel itself, so swiping or clicking works the same. Clicking a card does nothing here.',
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
