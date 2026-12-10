'use client';

import { NextProjects } from '@/components/project/next-projects';
import { projects } from '@/data/projects';
import type { CanvasEntry } from './registry';

export const nextProjects: CanvasEntry = {
  id: 'next-projects',
  title: 'End of a project',
  note: 'The home cards, words centred. Clicks open the project.',
  frames: projects
    .filter((p) => !p.hidden)
    .slice(0, 2)
    .map((p) => ({
      label: `After ${p.name}`,
      width: 900,
      height: 600,
      bare: true,
      render: () => <NextProjects project={p} />,
    })),
};
