'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion, type Transition } from 'motion/react';

/** No overshoot, quick enough to feel like part of the swap. */
const SHIFT: Transition = { type: 'spring', visualDuration: 0.3, bounce: 0 };

/** Holds the caption and eases its own height to the text's, so what follows
 *  glides instead of jumping. The text is not animated. */
export function CaptionBox({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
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
      transition={reduce ? { duration: 0 } : SHIFT}
    >
      <div ref={inner}>{children}</div>
    </motion.div>
  );
}
