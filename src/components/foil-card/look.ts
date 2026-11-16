import type { EditionParams } from './face-canvas';

/** Plate + light as tuned by hand in the plush jungle: a foil plate at rest,
 *  holographic light only under the pointer. One source for the home page and
 *  the plush jungle. */
export const PLATE_LOOK: Omit<EditionParams, 'edition' | 'phoneW' | 'phoneX' | 'phoneY'> = {
  cell: 3,
  intensity: 0.8,
  speed: 1,
  lean: 1,
  scale: 0.2,
  angle: 0,
  sparkle: 0.5,
  body: 0.85,
  hue: 30,
  scan: 0.1,
  reach: 0.6,
  sparkSize: 1,
  sparkSpeed: 0.2,
};

/** The phone fills the card edge to edge, a little below the top. */
export const FRAMING = { phoneW: 1, phoneX: 0, phoneY: 0.05 };

/** The Lit edge border: pale where the light hits, dark where it falls away. */
export const EDGE = { width: 2, opacity: 0.1, darkness: 0.15 };

/** The Bleed shadow: the card's own gradient glowing through underneath. */
export const BLEED = { strength: 0.05, offset: 36, blur: 32 };
