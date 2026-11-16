'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/button';
import { BackButton } from '@/components/navigation-header/back-button';
import styles from './canvas-shared.module.css';

export type CanvasMode = 'page' | 'canvas';

export interface CanvasChrome {
  view: CanvasMode;
  onView: (v: CanvasMode) => void;
  dials: boolean;
  onDials: () => void;
}

/** The top bar both views share. It is the site's own: the same Go Back
 *  pill, the same theme switch, the same ghost buttons, in the same place
 *  as the real navigation header. A view adds its own controls as children. */
export function CanvasBar({
  chrome,
  children,
}: {
  chrome: CanvasChrome;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <div className={styles.nav}>
      <div className={styles.navRow}>
        <div className={styles.navLeft}>
          <BackButton presence={false} onClick={() => router.push('/')} />
          <span className={styles.navTitle}>Plush jungle</span>
        </div>
        <div className={styles.navTools}>
          {children}
          <Button
            label={chrome.view === 'page' ? 'Canvas' : 'Page'}
            onClick={() => chrome.onView(chrome.view === 'page' ? 'canvas' : 'page')}
          />
          <Button label="Dials" pressed={chrome.dials} onClick={chrome.onDials} />
          <Button themeSwitch />
        </div>
      </div>
    </div>
  );
}
