import { createContext } from 'react';

export type GallerySnap = 'mandatory' | 'proximity' | 'none';

/** the end bounce: how far the pictures give, how long they take to get
 *  there and how long to come back */
export interface GalleryBounce {
  distance: number; // px
  outMs: number;
  backMs: number;
}

export interface GallerySettings {
  /** how a finger's swipe lands: always on a picture, only when close, or wherever it stops */
  touchSnap: GallerySnap;
  /** the same for a mouse or trackpad */
  mouseSnap: GallerySnap;
  /** one swipe moves one picture at most */
  onePerSwipe: boolean;
  gap: number; // px between pictures
  speed: number; // trackpad swipe, 1 is the browser's own
  settleMs: number; // the spring onto a picture
  pull: number; // % of half a picture a swipe may stop short of one and still be pulled onto it
  zone: number; // % of the width at each edge that is a click target
  bounce: GalleryBounce;
}

export const DEFAULT_GALLERY: GallerySettings = {
  touchSnap: 'mandatory',
  // soft, for a trackpad: the gallery's own spring settles a swipe
  mouseSnap: 'proximity',
  onePerSwipe: false,
  gap: 2,
  speed: 1.5,
  settleMs: 700,
  pull: 60,
  zone: 18,
  // an Apple rubber band: a boundary resists and settles without overshoot, over about 0.4s
  bounce: { distance: 32, outMs: 120, backMs: 400 },
};

/** lets the dev-only dials on a project page change a gallery in place */
export const GallerySettingsContext = createContext<GallerySettings>(DEFAULT_GALLERY);
