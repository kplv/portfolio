'use client';

import { useRef, useState } from 'react';

type Side = 'left' | 'right' | null;

/** Click the left or right edge of a gallery to go back or forward.
 *  Mouse and pen only (a finger already swipes), and not after a drag.
 *  Both edges stay live at the ends: what happens there is the caller's.
 *  Over an edge `data-side` is set, which the CSS turns into the same
 *  pointer cursor the arrow buttons under the gallery show. Spread `bind`
 *  on the element that holds the slides. */
export function useSideClick({
  zone,
  onPrev,
  onNext,
}: {
  /** how much of each edge counts, 0 to 0.5 */
  zone: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  const [side, setSide] = useState<Side>(null);
  const down = useRef<{ x: number; y: number } | null>(null);

  const sideAt = (e: React.PointerEvent | React.MouseEvent): Side => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = (e.clientX - r.left) / r.width;
    if (f < zone) return 'left';
    if (f > 1 - zone) return 'right';
    return null;
  };

  return {
    'data-side': side ?? undefined,
    onPointerMove: (e: React.PointerEvent) => {
      const next = e.pointerType === 'touch' ? null : sideAt(e);
      if (next !== side) setSide(next);
    },
    onPointerLeave: () => setSide(null),
    onPointerDown: (e: React.PointerEvent) => {
      down.current = { x: e.clientX, y: e.clientY };
    },
    onClick: (e: React.MouseEvent) => {
      const d = down.current;
      down.current = null;
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return;
      if ((e.nativeEvent as PointerEvent).pointerType === 'touch') return;
      const s = sideAt(e);
      if (s === 'left') onPrev();
      else if (s === 'right') onNext();
    },
  };
}
