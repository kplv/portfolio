'use client';

import { DialRoot } from 'dialkit';
import 'dialkit/styles.css';
import './dialkit-root.css';

/** DialKit tuning panels. Development only: mounted through `dev-dials`. */
export function DialKitRoot() {
  /* collapsed to small icons, bottom right: open only the panel you are using,
     and the toolbar up top stays clickable */
  return <DialRoot defaultOpen={false} position="bottom-right" />;
}
