'use client';

import { useEffect, useRef } from 'react';
import styles from './checklist.module.css';

export interface ChecklistProps {
  label: string;
  options: string[];
  /** the checked options, as bits: bit `i` is `options[i]` */
  value: number;
  onChange: (mask: number) => void;
}

/** Several options at once, in the same shape as the select pill: the pill
 *  says how many are on, and opens a list of checkboxes. */
export function Checklist({ label, options, value, onChange }: ChecklistProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  const on = options.filter((_, i) => value & (1 << i));

  // a press anywhere else closes it, as the browser's own menus do
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  return (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      <details ref={ref} className={styles.details}>
        <summary className={styles.pill} aria-label={`${label}: ${on.join(', ') || 'none'}`}>
          {on.length === 1 ? on[0] : on.length === options.length ? 'All' : `${on.length} of ${options.length}`}
        </summary>
        <div className={styles.menu}>
          <div className={styles.shortcuts}>
            <button type="button" onClick={() => onChange((1 << options.length) - 1)}>
              All
            </button>
            <button type="button" onClick={() => onChange(0)}>
              None
            </button>
          </div>
          {options.map((option, i) => (
            <label key={option} className={styles.option}>
              <input
                type="checkbox"
                checked={(value & (1 << i)) !== 0}
                onChange={(e) => onChange(e.target.checked ? value | (1 << i) : value & ~(1 << i))}
              />
              {option}
            </label>
          ))}
        </div>
      </details>
    </div>
  );
}
