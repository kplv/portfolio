'use client';

import styles from './switch.module.css';

export interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}

/** An on/off setting in the same shape as the stepper pill: a 36px capsule
 *  with a round thumb that slides across it. */
export function Switch({ label, checked, onChange }: SwitchProps) {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={styles.pill}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.thumb} />
      </button>
    </div>
  );
}
