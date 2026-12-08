'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type LoadingStyle = 'silhouette' | 'shimmer' | 'pulse' | 'none';

export interface Loading {
  style: LoadingStyle;
  /** keep the skeleton up even once the picture is there, to look at it */
  hold: boolean;
  /** ms added before a loaded picture shows, to feel a slow network */
  delay: number;
  /** bumped to play the loading again */
  run: number;
}

export const DEFAULT_LOADING: Loading = { style: 'shimmer', hold: false, delay: 0, run: 0 };

/** lets the dev-only dials, and /plush-jungle, change how pictures load */
export const LoadingContext = createContext<Loading>(DEFAULT_LOADING);

/** a replay with no delay set still has to be seen */
const REPLAY_MS = 1200;

/** Whether a picture may be shown. Give `ref` and `onLoad` to its <img>: the
 *  ref catches one that finished before React was there to hear it load. */
export function useReveal(src: string) {
  const { hold, delay, run } = useContext(LoadingContext);
  const [loadedSrc, setLoadedSrc] = useState('');
  const [waitedFor, setWaitedFor] = useState('');
  const wait = run ? Math.max(delay, REPLAY_MS) : delay;
  const token = `${run}:${wait}:${src}`;

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWaitedFor(token), wait);
    return () => clearTimeout(timer);
  }, [wait, token]);

  const onLoad = useCallback(() => setLoadedSrc(src), [src]);
  const ref = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.naturalWidth) setLoadedSrc(src);
    },
    [src],
  );

  const shown = loadedSrc === src && !hold && (!wait || waitedFor === token);
  return { shown, ref, onLoad };
}
