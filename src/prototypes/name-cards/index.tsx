'use client';

/* Prototype: "Denis Kopylov" with a small photo and a small resume card, as one
   thing to hover or tap, with no links. The whole answers first, then each
   object has its own answer. Three directions on one axis, what answers:
   movement, content or light. Shown on /canvas only. */

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import Image from 'next/image';
import styles from './name-cards.module.css';

export type NameCardsVariant = 'fan' | 'alive' | 'foil';

type Part = 'photo' | 'resume';

export interface NameCardsProps {
  variant: NameCardsVariant;
  /** show the hovered state without a pointer, to judge it */
  held?: boolean;
  /** fan: how far the two part, px. foil: how far a card tilts, degrees */
  amount?: number;
}

export function NameCards({ variant, held = false, amount = 12 }: NameCardsProps) {
  const root = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const [part, setPart] = useState<Part | null>(null);

  // a finger has no leave: a tap anywhere else puts it back
  useEffect(() => {
    if (!over) return;
    const outside = (e: globalThis.PointerEvent) => {
      if (root.current?.contains(e.target as Node)) return;
      setOver(false);
      setPart(null);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [over]);

  const tilt = (e: PointerEvent<HTMLElement>) => {
    if (variant !== 'foil' || e.pointerType === 'touch') return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - y) * 2 * amount}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * 2 * amount}deg`);
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
  };

  const settle = (el: HTMLElement) => {
    for (const v of ['--rx', '--ry', '--mx', '--my']) el.style.removeProperty(v);
  };

  /** the still element takes the pointer; what is inside it moves */
  const object = (name: Part, children: React.ReactNode) => (
    <span className={styles.spread} data-part={name}>
      <span
        className={styles.object}
        data-on={part === name || undefined}
        onPointerEnter={(e) => e.pointerType !== 'touch' && setPart(name)}
        onPointerMove={tilt}
        onPointerLeave={(e) => {
          if (e.pointerType === 'touch') return;
          setPart(null);
          settle(e.currentTarget);
        }}
        onPointerUp={(e) => e.pointerType === 'touch' && setPart(name)}
      >
        <span className={styles.body}>{children}</span>
      </span>
    </span>
  );

  return (
    <div
      ref={root}
      className={styles.root}
      data-variant={variant}
      data-over={over || held || undefined}
      style={{ '--amount': amount } as React.CSSProperties}
      onPointerEnter={(e) => e.pointerType !== 'touch' && setOver(true)}
      onPointerLeave={(e) => e.pointerType !== 'touch' && setOver(false)}
      onPointerUp={(e) => e.pointerType === 'touch' && setOver(true)}
    >
      <span className={styles.name}>Denis Kopylov</span>
      <span className={styles.hand} aria-hidden>
        {object(
          'photo',
          <span className={styles.photo}>
            <span className={styles.face}>
              <Image src="/images/denis-image.png" alt="" fill sizes="64px" draggable={false} />
            </span>
          </span>,
        )}
        {object(
          'resume',
          <span className={styles.resume}>
            <span className={styles.lines}>
              <i style={{ width: 28 }} />
              <i style={{ width: 15 }} />
              <i style={{ width: 22 }} />
            </span>
            <span className={styles.label}>
              Resume
              <br />
              1.3 MB
            </span>
          </span>,
        )}
      </span>
    </div>
  );
}
