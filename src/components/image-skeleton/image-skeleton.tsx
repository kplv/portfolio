'use client';

import { useContext, type CSSProperties } from 'react';
import { SKELETONS } from '@/data/skeletons';
import { LoadingContext, type LoadingStyle } from './loading';
import styles from './image-skeleton.module.css';

/** The shape of a picture while it loads: its traced outline, used as an SVG
 *  mask over a tint. Put it in the same box as an `object-fit: contain` image
 *  and the two line up. Colour comes from `--skeleton-color` on an ancestor. */
export function ImageSkeleton({
  src,
  shown,
  look,
}: {
  src: string;
  shown: boolean;
  /** instead of the one set around it */
  look?: LoadingStyle;
}) {
  const set = useContext(LoadingContext);
  const style = look ?? set.style;
  if (style === 'none') return null;

  const trace = style === 'pulse' ? undefined : SKELETONS[src];
  const mask = trace
    ? `url("data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${trace.w} ${trace.h}'><path fill-rule='evenodd' d='${trace.d}'/></svg>`,
      )}")`
    : undefined;

  return (
    <span
      className={styles.skeleton}
      data-style={style}
      data-done={shown}
      style={{ maskImage: mask, WebkitMaskImage: mask } as CSSProperties}
      aria-hidden
    />
  );
}
