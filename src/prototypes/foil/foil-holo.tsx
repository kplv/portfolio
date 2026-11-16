'use client';

import { useRef } from 'react';
import styles from './foil.module.css';

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** 1 · Holo — the pointer is the light source. Pure CSS, vars written straight to the node. */
export function FoilHolo({ accent, src }: { accent: string; src: string }) {
  const ref = useRef<HTMLDivElement | null>(null);

  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    el.style.setProperty('--mx', (clamp((e.clientX - b.left) / b.width) * 100).toFixed(1));
    el.style.setProperty('--my', (clamp((e.clientY - b.top) / b.height) * 100).toFixed(1));
    el.style.setProperty('--on', '1');
  };
  const leave = () => ref.current?.style.setProperty('--on', '0');

  return (
    <div
      ref={ref}
      className={`${styles.face} ${styles.holo}`}
      style={{ background: accent }}
      onPointerMove={move}
      onPointerLeave={leave}
      onPointerCancel={leave}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size card art */}
      <img className={styles.phone} src={src} alt="" draggable={false} />
      <span className={styles.rainbow} aria-hidden="true" />
      <span className={styles.glare} aria-hidden="true" />
      <span className={styles.grain} aria-hidden="true" />
    </div>
  );
}
