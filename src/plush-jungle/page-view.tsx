'use client';

import { CanvasBar, type CanvasChrome } from './canvas-chrome';
import { CanvasFrameView } from './canvas-frame';
import { canvasEntries } from './registry';
import shared from './canvas-shared.module.css';
import styles from './page-view.module.css';

/** The default view: the bordered, named frames in a grid, on a page that scrolls. */
export function PageView({ chrome }: { chrome: CanvasChrome }) {
  return (
    <div className={styles.page}>
      <CanvasBar chrome={chrome} />
      <div className={styles.content}>
        {canvasEntries.map((entry) => (
          <section key={entry.id} className={shared.entry}>
            {entry.mount?.()}
            <header className={shared.head}>
              <h2>{entry.title}</h2>
              {entry.note && <p>{entry.note}</p>}
            </header>
            <div className={styles.stack}>
              {entry.frames.map((f) => (
                <CanvasFrameView key={f.label} frame={f} fluid />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
