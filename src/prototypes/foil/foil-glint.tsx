import styles from './foil.module.css';

const SPARKS = [
  { left: '18%', top: '16%', delay: '0s' },
  { left: '74%', top: '26%', delay: '1.1s' },
  { left: '56%', top: '62%', delay: '2.2s' },
  { left: '26%', top: '78%', delay: '0.6s' },
  { left: '84%', top: '84%', delay: '1.7s' },
];

/** 3 · Glint — foil stamp. No pointer: a sweep of light and a few sparkles on a loop. */
export function FoilGlint({ accent, src }: { accent: string; src: string }) {
  return (
    <div className={styles.face} style={{ background: accent }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size card art */}
      <img className={styles.phone} src={src} alt="" draggable={false} />
      <span className={styles.ruled} aria-hidden="true" />
      <span className={styles.sweep} aria-hidden="true" />
      {SPARKS.map((s) => (
        <span
          key={s.left + s.top}
          className={styles.spark}
          aria-hidden="true"
          style={{ left: s.left, top: s.top, animationDelay: s.delay }}
        />
      ))}
    </div>
  );
}
