'use client';

/* The pan/zoom canvas view. The alternate view of /plush-jungle
   (`?view=canvas`, or the toolbar's Canvas button). */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/button';
import { CanvasBar, type CanvasChrome } from './canvas-chrome';
import { CanvasFrameView } from './canvas-frame';
import { canvasEntries } from './registry';
import shared from './canvas-shared.module.css';
import styles from './canvas-view.module.css';

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 2.5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Wheel pans, pinch or ⌘/Ctrl+wheel zooms toward the cursor, dragging the
 *  empty canvas pans. Frames stay fully interactive. */
export function CanvasView({ chrome }: { chrome: CanvasChrome }) {
  const view = useRef<HTMLDivElement | null>(null);
  const world = useRef<HTMLDivElement | null>(null);
  const cam = useRef({ x: 64, y: 96, z: 1 });
  const panning = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const [zoom, setZoom] = useState(100);

  const apply = useCallback(() => {
    const { x, y, z } = cam.current;
    if (world.current) world.current.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
    setZoom(Math.round(z * 100));
  }, []);

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    apply();
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const c = cam.current;
      if (e.ctrlKey || e.metaKey) {
        const next = clamp(c.z * Math.exp(-e.deltaY * 0.01), MIN_ZOOM, MAX_ZOOM);
        const r = el.getBoundingClientRect();
        const px = e.clientX - r.left;
        const py = e.clientY - r.top;
        c.x = px - ((px - c.x) * next) / c.z;
        c.y = py - ((py - c.y) * next) / c.z;
        c.z = next;
      } else {
        c.x -= e.deltaX;
        c.y -= e.deltaY;
      }
      apply();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [apply]);

  const onDown = (e: React.PointerEvent) => {
    const t = e.target as HTMLElement;
    if (t !== view.current && !t.closest('[data-pan]')) return;
    panning.current = { x: e.clientX, y: e.clientY, cx: cam.current.x, cy: cam.current.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const p = panning.current;
    if (!p) return;
    cam.current.x = p.cx + (e.clientX - p.x);
    cam.current.y = p.cy + (e.clientY - p.y);
    apply();
  };
  const onUp = () => {
    panning.current = null;
  };

  const fit = () => {
    const v = view.current;
    const w = world.current;
    if (!v || !w) return;
    const z = clamp(
      Math.min((v.clientWidth - 96) / w.offsetWidth, (v.clientHeight - 160) / w.offsetHeight),
      MIN_ZOOM,
      1,
    );
    cam.current = { x: 48, y: 96, z };
    apply();
  };

  const reset = () => {
    cam.current = { x: 64, y: 96, z: 1 };
    apply();
  };

  return (
    <div
      ref={view}
      className={styles.view}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <CanvasBar chrome={chrome}>
        <span className={shared.navTitle}>{zoom}%</span>
        <Button label="Reset" onClick={reset} />
        <Button label="Fit" onClick={fit} />
      </CanvasBar>

      <div ref={world} className={styles.world}>
        {canvasEntries.map((entry) => (
          <section key={entry.id} className={shared.entry} data-pan>
            {entry.mount?.()}
            <header className={shared.head} data-pan>
              <h2>{entry.title}</h2>
              {entry.note && <p>{entry.note}</p>}
            </header>
            <div className={styles.row} data-pan>
              {entry.frames.map((f) => (
                <CanvasFrameView key={f.label} frame={f} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
