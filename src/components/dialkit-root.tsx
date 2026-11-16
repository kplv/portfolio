'use client';

import { DialRoot } from 'dialkit';
import 'dialkit/styles.css';

/** DialKit tuning panels. Mounted only by the dev-only /plush-jungle route
 *  (see src/app/plush-jungle/layout.tsx), never in the app shell — the dials
 *  still resolve to their defaults everywhere else. */
export function DialKitRoot() {
  /* collapsed to small icons, bottom right: open only the panel you are using,
     and the toolbar up top stays clickable */
  return <DialRoot defaultOpen={false} position="bottom-right" />;
}
