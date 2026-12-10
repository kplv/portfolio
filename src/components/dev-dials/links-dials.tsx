'use client';

/* The home links' panel: how a name changes on hover, and how the row makes
   room for it. Development only: loaded through `dev-dials`, so DialKit never
   reaches a production build. Its config is home-links.ts, imported by a
   relative path so Save changes can write a tuned version back there. */

import { useEffect } from 'react';
import { useDialKitController } from 'dialkit';
import { HOME_LINKS } from '../social-link/morph/home-links';
import { settingsFrom, type MorphSettings } from '../social-link/morph/morph-links';

export default function LinksDials({ onChange }: { onChange: (settings: MorphSettings) => void }) {
  const dial = useDialKitController('Links', HOME_LINKS, {
    // a new id leaves the versions saved under the old one behind (cleared on
    // 10 December 2026, once v3 became the default)
    id: 'home-links-2',
    persist: true,
    onAction: (path) => {
      if (path === 'reset') dial.resetValues();
    },
  });
  const v = dial.values;
  const key = JSON.stringify(v);

  useEffect(() => {
    onChange(settingsFrom(JSON.parse(key)));
  }, [onChange, key]);

  return null;
}
