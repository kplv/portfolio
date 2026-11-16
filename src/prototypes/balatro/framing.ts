'use client';

/* How the image sits in the card — scale, sideways shift, top gap — held
   in one tiny store so a single DialKit panel (see framing-dial.tsx)
   reframes every Balatro card on the page at once. */

import { useSyncExternalStore } from 'react';

export interface Framing {
  scale: number;
  x: number;
  y: number;
}

let current: Framing = { scale: 1, x: 0, y: 0.05 };
const subs = new Set<() => void>();

export function setFraming(next: Framing) {
  if (next.scale === current.scale && next.x === current.x && next.y === current.y) return;
  current = next;
  subs.forEach((s) => s());
}

export const useFraming = () =>
  useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => current,
    () => current,
  );
