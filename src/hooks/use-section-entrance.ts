'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';
import { ROUTE_SECTION_REDUCED_MOTION_TARGET } from '@/config/page-motion';

/* false on the server, and in the browser until the first page has hydrated */
let arrived = false;

/** How a page section comes in. On the first load the server sends it visible
 *  and CSS plays the entrance (see `[data-first-load]` in globals.css), so
 *  nothing waits for JavaScript to be seen. After that, moving between pages,
 *  motion plays it as before. Spread the result on the section's motion element;
 *  `order` is its place in the stagger. */
export function useSectionEntrance() {
  const [first] = useState(() => !arrived);
  const reduce = useReducedMotion();
  useEffect(() => {
    arrived = true;
  }, []);

  return (order: number) =>
    first
      ? {
          initial: false as const,
          'data-first-load': true,
          style: { '--enter-order': order } as CSSProperties,
        }
      : { initial: reduce ? ROUTE_SECTION_REDUCED_MOTION_TARGET : 'hidden' };
}
