'use client';

import dynamic from 'next/dynamic';

/* Agentation, fetched only in development: a static import ships it to visitors. */
const Agentation =
  process.env.NODE_ENV === 'development'
    ? dynamic(() => import('agentation').then((m) => m.Agentation), { ssr: false })
    : null;

export function DevFeedback() {
  return Agentation ? <Agentation endpoint="http://localhost:4747" /> : null;
}
