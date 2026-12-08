'use client';

import { LoadingContext, type LoadingStyle } from '@/components/image-skeleton';
import { ProjectList } from '@/components/project-list';
import { ProjectMediaBlock } from '@/components/project/media-block';
import { getAccentSolid, projects } from '@/data/projects';
import { SAMPLE_ITEMS } from '@/prototypes/gallery';
import type { CanvasEntry, CanvasFrame } from './registry';

const home = projects.filter((p) => !p.hidden);
const accent = '#1f3df5';
const styles: LoadingStyle[] = ['silhouette', 'shimmer', 'pulse', 'none'];

const frame = (
  label: string,
  width: number,
  height: number,
  picture: 'cards' | 'gallery',
): CanvasFrame => ({
  label,
  width,
  height,
  controls: [
    {
      kind: 'select',
      key: 'style',
      label: 'Loading style',
      options: ['Silhouette', 'Silhouette, shimmer', 'Pulsing box', 'Nothing'],
      value: styles.indexOf('shimmer'),
      min: 0,
      max: styles.length - 1,
      step: 1,
    },
    { kind: 'switch', key: 'hold', label: 'Hold loading', min: 0, max: 1, step: 1, value: 1 },
  ],
  render: (v) => (
    <LoadingContext value={{ style: styles[v.style], hold: v.hold === 1, delay: 0, run: 0 }}>
      {picture === 'cards' ? (
        <ProjectList projects={home} />
      ) : (
        <ProjectMediaBlock
          media={SAMPLE_ITEMS.slice(0, 4)}
          accent={accent}
          accentSolid={getAccentSolid(accent)}
        />
      )}
    </LoadingContext>
  ),
});

export const pictureLoading: CanvasEntry = {
  id: 'picture-loading',
  title: 'Picture loading — SVG skeletons',
  note: 'Each picture\'s outline, traced by scripts/trace-skeletons.mjs, is the skeleton while it loads. Held here so it can be judged; switch "Hold loading" off to see it hand over to the picture.',
  frames: [frame('Home cards', 960, 520, 'cards'), frame('Project gallery', 720, 640, 'gallery')],
};
