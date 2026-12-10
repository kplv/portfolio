'use client';

/* The DialKit root for dev-only tuning panels. A production build renders
   nothing: no panel may ever show there. */

import dynamic from 'next/dynamic';

/** The one root every panel on the page shows up in. */
export const DevDialRoot =
  process.env.NODE_ENV === 'development'
    ? dynamic(() => import('@/components/dialkit-root').then((m) => m.DialKitRoot), { ssr: false })
    : () => null;

/** The home links' panel (see links-dials.tsx). Nothing in production. */
export const DevLinksDials =
  process.env.NODE_ENV === 'development'
    ? dynamic(() => import('./links-dials'), { ssr: false })
    : () => null;
