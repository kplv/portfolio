'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion, type Transition } from 'motion/react';

/** How the page below a caption moves when the next caption is longer or
 *  shorter. No overshoot, quick enough to feel like part of the swap. */
export const DEFAULT_CAPTION_SHIFT: Transition = { type: 'spring', visualDuration: 0.3, bounce: 0 };

/** lets the dev-only dials on a project page, and /plush-jungle, change it */
export const CaptionShiftContext = createContext<Transition>(DEFAULT_CAPTION_SHIFT);

/** Holds the caption and eases its own height to the text's, so what follows
 *  glides instead of jumping. The text is not animated. */
export function CaptionBox({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  const transition = useContext(CaptionShiftContext);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      style={{ width: '100%', overflow: 'clip' }}
      initial={false}
      animate={{ height: height ?? 'auto' }}
      transition={reduce ? { duration: 0 } : transition}
    >
      <div ref={inner}>{children}</div>
    </motion.div>
  );
}
