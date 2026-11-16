'use client';

import { useEffect } from 'react';
import { useDialKit, type DialConfig } from 'dialkit';
import { setFraming } from './framing';

const config = {
  /** image width as a share of the card; 1 is edge to edge */
  scale: [1, 0.5, 1.6, 0.01],
  /** sideways shift, in card widths: this is the crop left/right */
  x: [0, -0.5, 0.5, 0.005],
  /** gap above the phone, in card heights: negative crops the top */
  y: [0.05, -0.3, 0.5, 0.005],
} satisfies DialConfig;

/** Renders nothing: owns the "Card image" DialKit panel and feeds the framing store. */
export function FramingDial() {
  const d = useDialKit('Card image', config);
  useEffect(() => {
    setFraming({ scale: d.scale, x: d.x, y: d.y });
  }, [d.scale, d.x, d.y]);
  return null;
}
