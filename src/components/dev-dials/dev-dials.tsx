'use client';

/* DialKit panels on the real pages, for tuning in place. Development only:
   a production build renders the children and nothing else. */

import { useMemo, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import type { Transition } from 'motion/react';
import { useDialKitController, type DialConfig } from 'dialkit';
import { LoadingContext, type LoadingStyle } from '@/components/image-skeleton';
import { CaptionShiftContext } from '@/components/project/media-label';

const DEV = process.env.NODE_ENV === 'development';

/** The one root every panel on the page shows up in. */
export const DevDialRoot = DEV
  ? dynamic(() => import('@/components/dialkit-root').then((m) => m.DialKitRoot), { ssr: false })
  : () => null;

/** `presets.quiet` → `quiet` */
const lastName = (path: string) => path.slice(path.lastIndexOf('.') + 1);

/* ── picture loading ─────────────────────────────────────── */

const loadingConfig = {
  style: {
    type: 'select' as const,
    options: [
      { value: 'silhouette', label: 'Silhouette' },
      { value: 'shimmer', label: 'Silhouette, shimmer' },
      { value: 'pulse', label: 'Pulsing box' },
      { value: 'none', label: 'Nothing' },
    ],
    default: 'shimmer',
  },
  hold: false as boolean,
  delay: [0, 0, 5000, 100],
  replay: { type: 'action' as const, label: 'Replay loading' },
  presets: {
    recommended: { type: 'action' as const, label: 'Default' },
    quiet: { type: 'action' as const, label: 'Quiet, no sweep' },
    shimmer: { type: 'action' as const, label: 'Slow network' },
    look: { type: 'action' as const, label: 'Hold to look' },
    before: { type: 'action' as const, label: 'No skeleton' },
  },
} satisfies DialConfig;

const LOADING_PRESETS: Record<string, { style: string; hold: boolean; delay: number }> = {
  recommended: { style: 'shimmer', hold: false, delay: 0 },
  quiet: { style: 'silhouette', hold: false, delay: 0 },
  shimmer: { style: 'shimmer', hold: false, delay: 2500 },
  look: { style: 'shimmer', hold: true, delay: 0 },
  before: { style: 'none', hold: false, delay: 0 },
};

function LoadingPanel({ children }: { children: ReactNode }) {
  const [run, setRun] = useState(0);
  const dial = useDialKitController('Picture loading', loadingConfig, {
    // a new id, so values saved under the old default do not override this one
    id: 'picture-loading-2',
    // kept across reloads, so a delay can be felt on a fresh load
    persist: true,
    onAction: (path) => {
      if (path === 'replay') setRun((n) => n + 1);
      const preset = LOADING_PRESETS[lastName(path)];
      if (preset) dial.setValues(preset);
    },
  });
  const { style, hold, delay } = dial.values;
  const loading = useMemo(
    () => ({ style: style as LoadingStyle, hold, delay, run }),
    [style, hold, delay, run],
  );
  return <LoadingContext value={loading}>{children}</LoadingContext>;
}

export function LoadingDials({ children }: { children: ReactNode }) {
  return DEV ? <LoadingPanel>{children}</LoadingPanel> : children;
}

/* ── the page below a caption (project pages) ────────────── */

const shiftConfig = {
  curve: {
    type: 'select' as const,
    options: [
      { value: 'spring', label: 'Spring' },
      { value: 'easeOut', label: 'Ease out' },
    ],
    default: 'spring',
  },
  duration: [300, 0, 900, 20],
  bounce: [0, 0, 0.5, 0.05],
  presets: {
    recommended: { type: 'action' as const, label: 'Default' },
    quick: { type: 'action' as const, label: 'Quick (Emil)' },
    apple: { type: 'action' as const, label: 'Apple sheet' },
    soft: { type: 'action' as const, label: 'Soft' },
    bouncy: { type: 'action' as const, label: 'Bouncy' },
    off: { type: 'action' as const, label: 'Off, jumps' },
  },
} satisfies DialConfig;

const SHIFT_PRESETS: Record<string, { curve: string; duration: number; bounce: number }> = {
  recommended: { curve: 'spring', duration: 300, bounce: 0 },
  quick: { curve: 'easeOut', duration: 200, bounce: 0 },
  apple: { curve: 'spring', duration: 400, bounce: 0 },
  soft: { curve: 'spring', duration: 600, bounce: 0 },
  bouncy: { curve: 'spring', duration: 450, bounce: 0.25 },
  off: { curve: 'easeOut', duration: 0, bounce: 0 },
};

function ShiftPanel({ children }: { children: ReactNode }) {
  const dial = useDialKitController('Caption shift', shiftConfig, {
    id: 'caption-shift',
    persist: true,
    onAction: (path) => {
      const preset = SHIFT_PRESETS[lastName(path)];
      if (preset) dial.setValues(preset);
    },
  });
  const { curve, duration, bounce } = dial.values;
  const transition = useMemo<Transition>(() => {
    const seconds = duration / 1000;
    if (!seconds) return { duration: 0 };
    return curve === 'spring'
      ? { type: 'spring', visualDuration: seconds, bounce }
      : { duration: seconds, ease: [0.23, 1, 0.32, 1] };
  }, [curve, duration, bounce]);
  return <CaptionShiftContext value={transition}>{children}</CaptionShiftContext>;
}

export function CaptionShiftDials({ children }: { children: ReactNode }) {
  return DEV ? <ShiftPanel>{children}</ShiftPanel> : children;
}
