'use client';

import { useEffect, useRef, useState } from 'react';
import { TextMorph } from 'torph/react';
import { TORPH } from './presets';
import styles from './social-link-proto.module.css';

export interface MorphLabelProps {
  /** the link's real name: what it reads at rest, and what a screen reader says */
  name: string;
  /** what it turns into while a mouse or pen is over the link */
  hover: string;
  /** index into TORPH */
  torph: number;
  /** ms */
  duration: number;
  /** show the hover state without a pointer, to judge it */
  held?: boolean;
}

/** A social link's label that morphs while its link is hovered. It listens on
 *  the link it sits in, so the whole hit area counts. Touch and keyboard leave
 *  it alone: a tap has no leave, and keyboard moves are not animated. The name
 *  holds the width, so neighbours never move under the pointer. */
export function MorphLabel({ name, hover, torph, duration, held }: MorphLabelProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [over, setOver] = useState(false);
  const { plugins, spring } = TORPH[torph];

  useEffect(() => {
    const link = ref.current?.closest('a');
    if (!link) return;
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') setOver(true);
    };
    const leave = () => setOver(false);
    link.addEventListener('pointerenter', enter);
    link.addEventListener('pointerleave', leave);
    return () => {
      link.removeEventListener('pointerenter', enter);
      link.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <span ref={ref} className={styles.slot}>
      <span className={styles.sizer}>{name}</span>
      <span className={styles.stage} aria-hidden>
        <TextMorph
          key={torph}
          as="span"
          duration={duration}
          {...(spring ? { ease: spring(duration) } : {})}
          plugins={plugins}
        >
          {held || over ? hover : name}
        </TextMorph>
      </span>
    </span>
  );
}
