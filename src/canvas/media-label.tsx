'use client';

import { useState } from 'react';
import { MediaLabel } from '@/components/project/media-label';
import { projects } from '@/data/projects';
import type { CanvasEntry } from './registry';

/** the label as a gallery drives it, with the arrows going round */
function Cycling({ total }: { total: number }) {
  const [current, setCurrent] = useState(1);
  const step = (by: number) => setCurrent((c) => ((c - 1 + by + total) % total) + 1);
  return (
    <MediaLabel
      accent={projects[0].accent}
      current={current}
      total={total}
      onPrev={() => step(-1)}
      onNext={() => step(1)}
      label="Charging statistics redesign used components and patterns from the established design system."
    />
  );
}

export const mediaLabel: CanvasEntry = {
  id: 'media-label',
  title: 'Gallery counter and caption',
  note: 'The figure blurs into the next one in 200ms; the caption swaps at once.',
  frames: [
    { label: 'Three pictures', width: 720, height: 160, bare: true, render: () => <Cycling total={3} /> },
    { label: 'Two digits', width: 720, height: 160, bare: true, render: () => <Cycling total={14} /> },
  ],
};
