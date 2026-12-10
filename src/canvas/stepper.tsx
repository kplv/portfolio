'use client';

import { useEffect, useRef } from 'react';
import styles from './stepper.module.css';

export interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}

const HOLD_DELAY = 350;
const HOLD_EVERY = 70;
/** px of drag per step when scrubbing the value */
const SCRUB = 8;

/** A setting in the shape of the carousel's arrow switch (the media-label
 *  pill): ‹ value ›. Click to step, hold to repeat, drag the value to scrub,
 *  arrow keys when focused (Shift for ×10). */
export function Stepper({ label, value, min, max, step, onChange }: StepperProps) {
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)));
  const live = useRef({ value, min, max, step, onChange });
  useEffect(() => {
    live.current = { value, min, max, step, onChange };
  });

  const timers = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({});
  const stopHold = () => {
    clearTimeout(timers.current.t);
    clearInterval(timers.current.i);
  };
  useEffect(() => stopHold, []);

  const set = (v: number) => {
    const c = live.current;
    const snapped = Math.round(v / c.step) * c.step;
    c.onChange(Number(Math.min(c.max, Math.max(c.min, snapped)).toFixed(6)));
  };
  const nudge = (dir: 1 | -1, mult = 1) => set(live.current.value + dir * live.current.step * mult);

  const startHold = (dir: 1 | -1) => (e: React.PointerEvent) => {
    e.preventDefault();
    nudge(dir);
    timers.current.t = setTimeout(() => {
      timers.current.i = setInterval(() => nudge(dir), HOLD_EVERY);
    }, HOLD_DELAY);
  };

  const scrub = useRef<{ x: number; v: number } | null>(null);
  const onValueDown = (e: React.PointerEvent) => {
    scrub.current = { x: e.clientX, v: live.current.value };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onValueMove = (e: React.PointerEvent) => {
    const s = scrub.current;
    if (!s) return;
    set(s.v + Math.round((e.clientX - s.x) / SCRUB) * live.current.step);
  };
  const onValueUp = () => {
    scrub.current = null;
  };

  const onKey = (e: React.KeyboardEvent) => {
    const mult = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') nudge(1, mult);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') nudge(-1, mult);
    else if (e.key === 'Home') set(live.current.min);
    else if (e.key === 'End') set(live.current.max);
    else return;
    e.preventDefault();
  };

  return (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      <div className={styles.pill}>
        <button
          type="button"
          className={`${styles.arrow} ${styles.prev}`}
          aria-label={`Decrease ${label}`}
          disabled={value <= min}
          onPointerDown={startHold(-1)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              nudge(-1);
            }
          }}
        >
          <span className={styles.flip}>
            <span className={styles.glyph} />
          </span>
        </button>
        <span
          className={styles.value}
          role="spinbutton"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          onKeyDown={onKey}
          onPointerDown={onValueDown}
          onPointerMove={onValueMove}
          onPointerUp={onValueUp}
          onPointerCancel={onValueUp}
        >
          {value.toFixed(decimals)}
        </span>
        <button
          type="button"
          className={`${styles.arrow} ${styles.next}`}
          aria-label={`Increase ${label}`}
          disabled={value >= max}
          onPointerDown={startHold(1)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              nudge(1);
            }
          }}
        >
          <span className={styles.glyph} />
        </button>
      </div>
    </div>
  );
}
