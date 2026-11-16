'use client';

import { DialRoot } from 'dialkit';
import 'dialkit/styles.css';

/** DialKit tuning panels. Mounted only by the dev-only /plush-jungle route
 *  (see src/app/plush-jungle/layout.tsx), never in the app shell — the dials
 *  still resolve to their defaults everywhere else. */
export function DialKitRoot() {
  return <DialRoot />;
}
