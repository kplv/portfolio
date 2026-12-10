'use client';

import styles from './select.module.css';

export interface SelectProps {
  label: string;
  options: string[];
  /** index into `options` */
  value: number;
  onChange: (index: number) => void;
}

/** A choice of named options in the same shape as the stepper pill: the
 *  browser's own menu, so a long list stays usable. */
export function Select({ label, options, value, onChange }: SelectProps) {
  return (
    <label className={styles.row}>
      <span className={styles.label}>{label}</span>
      <select
        className={styles.pill}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {options.map((option, i) => (
          <option key={option} value={i}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
