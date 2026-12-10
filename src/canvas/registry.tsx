'use client';

/* The canvas registry. One entry per thing under work; one frame per state
   worth looking at. Add a frame here whenever a component gains a variant:
   /canvas is where it gets judged. Dev only: the route 404s in production. */

import type { ReactNode } from 'react';
import { backButton } from './back-button';
import { mediaLabel } from './media-label';
import { nameCards } from './name-cards';
import { nextProjects } from './next-projects';
import { textChange } from './text-change';

export interface CanvasControl {
  /** `switch` is an on/off (value 0 or 1), `select` picks one of `options`
   *  (value is its index), `checklist` picks any of them (value is a bitmask,
   *  bit i for options[i]); the default is a stepper */
  kind?: 'switch' | 'select' | 'checklist';
  options?: string[];
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
}

export interface CanvasFrame {
  label: string;
  width: number;
  height: number;
  /** No border or glass around the frame, for a component that should sit on the page as it will. */
  bare?: boolean;
  /** The few settings that matter most for this state, as sliders under the frame. */
  controls?: CanvasControl[];
  render: (values: Record<string, number>) => ReactNode;
}

export interface CanvasEntry {
  id: string;
  title: string;
  note?: string;
  /** Rendered once, invisibly, in both views: a home for shared DialKit panels. */
  mount?: () => ReactNode;
  frames: CanvasFrame[];
}

export const canvasEntries: CanvasEntry[] = [textChange, nameCards, mediaLabel, nextProjects, backButton];
