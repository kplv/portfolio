'use client';

import { useState } from 'react';
import { DialKitRoot } from '@/components/dialkit-root';
import { CanvasView } from './canvas-view';
import type { CanvasMode } from './canvas-chrome';
import { PageView } from './page-view';

/** /plush-jungle. Page is the default; `?view=canvas` (or the toolbar) swaps to the
 *  pan/zoom canvas. The choice is written back to the URL so it survives reload. */
export function PlushJungle({ initialView }: { initialView: CanvasMode }) {
  const [view, setView] = useState<CanvasMode>(initialView);
  const [dials, setDials] = useState(false);

  const onView = (v: CanvasMode) => {
    setView(v);
    const url = new URL(window.location.href);
    if (v === 'page') url.searchParams.delete('view');
    else url.searchParams.set('view', v);
    window.history.replaceState(null, '', url);
  };

  const chrome = { view, onView, dials, onDials: () => setDials((d) => !d) };

  return (
    <>
      {view === 'page' ? <PageView chrome={chrome} /> : <CanvasView chrome={chrome} />}
      {dials && <DialKitRoot />}
    </>
  );
}
