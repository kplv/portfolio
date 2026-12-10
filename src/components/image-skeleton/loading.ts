'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type LoadingStyle = 'silhouette' | 'shimmer' | 'pulse' | 'none';

/** what a home card shows while its picture is on the way */
export type CardLoading = 'text' | 'outline' | 'both' | 'none';

/** how a card's picture comes in once it is there: a little rise on a spring */
export interface Arrive {
  ms: number;
  bounce: number;
  rise: number; // px it comes up
  from: number; // scale it starts at
}

export const DEFAULT_ARRIVE: Arrive = { ms: 220, bounce: 0.3, rise: 8, from: 0.96 };

export interface Loading {
  card: CardLoading;
  arrive: Arrive;
  /** one pass of the light through a card's text, ms */
  textMs: number;
  style: LoadingStyle;
  /** keep the skeleton up even once the picture is there, to look at it */
  hold: boolean;
  /** ms added before a loaded picture shows, to feel a slow network */
  delay: number;
  /** bumped to play the loading again */
  run: number;
}

export const DEFAULT_LOADING: Loading = {
  card: 'text',
  arrive: DEFAULT_ARRIVE,
  textMs: 1600,
  style: 'pulse',
  hold: false,
  delay: 0,
  run: 0,
};

/** one place to change how pictures load, for part of a page or all of it */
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
