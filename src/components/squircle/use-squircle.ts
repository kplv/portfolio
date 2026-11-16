'use client';

import { useCallback } from 'react';
import { squirclePath } from './squircle-path';

/** A ref callback that gives an element the iOS continuous corner. It measures the
 *  box, clips it with the smoothed path and follows resizes; the CSS
 *  `border-radius` stays as the fallback until it runs (and without JS).
 *
 *  It clips, so use it on shapes that need no outside shadow or focus outline
 *  (media, static cards), not on buttons. */
export function useSquircle(radius = 24, smoothing = 0.6) {
  return useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      const apply = (w: number, h: number) => {
        if (!w || !h) return;
        el.style.clipPath = `path('${squirclePath(w, h, radius, smoothing)}')`;
        el.style.borderRadius = '0';
      };
      apply(el.offsetWidth, el.offsetHeight);
      /* the observer reports the exact (fractional) border box, unaffected by
         transforms. A whole-pixel size would make the path a hair bigger than
         the box, and the box would then clip the last of each curve. */
      const ro = new ResizeObserver(([entry]) => {
        const box = entry.borderBoxSize?.[0];
        apply(box ? box.inlineSize : el.offsetWidth, box ? box.blockSize : el.offsetHeight);
      });
      ro.observe(el);
      return () => {
        ro.disconnect();
        el.style.clipPath = '';
        el.style.borderRadius = '';
      };
    },
    [radius, smoothing],
  );
}
