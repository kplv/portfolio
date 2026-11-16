'use client';

/* Corners for the project media blocks: the same box, three ways to round it.
   Throwaway surface, rendered only on /plush-jungle.

   iOS does not use a circular corner. Its "continuous" corner leaves the
   straight edge earlier and eases into the curve, so there is no point where
   the edge suddenly turns. Three ways to get that on the web:

   A · Round        border-radius, a circular arc (what the site has).
   B · CSS squircle `corner-shape: superellipse(k)`. One line of CSS, exact,
                    but Chromium only for now (falls back to round).
   C · Smoothed path A clip-path built from Figma's corner-smoothing curve
                    (60% is what iOS uses). Works in every browser, but is
                    measured in JS and clips shadows and outlines. */

import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';

import { squirclePath } from '@/components/squircle';

const noop = () => () => {};
const supportsCornerShape = () =>
  typeof CSS !== 'undefined' && CSS.supports('corner-shape', 'superellipse(2)');

export type CornerMode = 'round' | 'css' | 'path';

/** A box with one of the three corners. `overlay` draws the plain round
 *  corner as a red outline over it, so the difference is visible. */
export function CornerBox({
  mode,
  radius,
  curve,
  smoothing,
  overlay,
  children,
}: {
  mode: CornerMode;
  radius: number;
  /** superellipse exponent for mode "css": 1 is round, 2 a squircle, 2.3 about iOS */
  curve: number;
  /** Figma corner smoothing for mode "path": 0 is round, 0.6 is iOS */
  smoothing: number;
  overlay: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const cssOk = useSyncExternalStore(noop, supportsCornerShape, () => false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (mode !== 'path') {
      el.style.clipPath = '';
      return;
    }
    const apply = (w: number, h: number) => {
      el.style.clipPath = `path('${squirclePath(w, h, radius, smoothing)}')`;
    };
    apply(el.offsetWidth, el.offsetHeight);
    const ro = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize?.[0];
      apply(box ? box.inlineSize : el.offsetWidth, box ? box.blockSize : el.offsetHeight);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode, radius, smoothing]);

  const style: CSSProperties = {
    position: 'absolute',
    inset: 0,
    overflow: 'hidden',
    borderRadius: radius,
    ...(mode === 'css' && cssOk ? { cornerShape: `superellipse(${curve})` } : {}),
  } as CSSProperties;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={ref} style={style}>
        {children}
      </div>
      {overlay && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: radius,
            border: '1.5px solid #ff2d55',
            pointerEvents: 'none',
          }}
        />
      )}
      {mode === 'css' && !cssOk && (
        <span
          style={{
            position: 'absolute',
            left: 16,
            top: 12,
            fontSize: 'var(--text-tertiary-size)',
            color: '#ff2d55',
          }}
        >
          corner-shape is not supported in this browser: showing round
        </span>
      )}
    </div>
  );
}

/** What the media block shows: the accent gradient and a screenshot. */
export function MediaSample() {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'linear-gradient(160deg, oklch(0.97 0.03 195), oklch(0.93 0.05 280))',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- prototype sample */}
      <img
        src="/images/projects/ostrom/ev-stats.png"
        alt=""
        draggable={false}
        style={{
          position: 'absolute',
          left: '5%',
          top: '15%',
          width: '90%',
          height: '100%',
          objectFit: 'contain',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}
