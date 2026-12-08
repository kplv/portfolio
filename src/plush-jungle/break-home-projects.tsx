'use client';

/* break-ui for the home projects: the pile (desktop) and the ring (phone)
   fed the worst realistic projects, behind a dev-only Demo / Worst case /
   Empty / One / Many toggle that lives in the URL (?data=…). Dev only, like
   everything in src/plush-jungle: nothing here reaches the app routes. */

import { Component, useSyncExternalStore, type ReactNode } from 'react';
import { ProjectPile, ProjectRing } from '@/components/project-stack';
import { projects, type Project } from '@/data/projects';
import type { CanvasEntry, CanvasFrame } from './registry';

const byId = (id: string) => projects.find((p) => p.id === id)!;
const ostrom = byId('1');
const trade = byId('2');
const sber = byId('3');
const playground = byId('4');

const demo = projects.filter((p) => !p.hidden);

/** The failures spread across the rows, the front ones first, as real data
 *  would have them. Each is something this portfolio could plausibly hold. */
const worst: Project[] = [
  /* 1: a long name and a long line (the next job, described in full) */
  {
    ...trade,
    id: 'w1',
    slug: 'w1',
    name: 'Finanzfluss Copilot & Portfolio Analytics',
    homeCaption:
      'a money app that explains your portfolio, plans your retirement and teaches 1.2M people about ETFs, taxes and pensions',
  },
  /* 2: German, with a compound that has no break in it */
  {
    ...ostrom,
    id: 'w2',
    slug: 'w2',
    name: 'Vermögensverwaltung',
    homeCaption: 'Barrierefreiheitsrichtlinienumsetzung für eine Vermögensplattform',
  },
  /* 3: the real "More…" project, unhidden: no homeCaption, and its sections
     are videos only, so it has no images to show */
  { ...playground, id: 'w3', slug: 'w3', hidden: false },
  /* 4: Cyrillic, and an image that 404s next to a real one */
  {
    ...sber,
    id: 'w4',
    slug: 'w4',
    name: 'Сбер Девайсы',
    homeCaption: 'голосовой ассистент для дома, ещё до ChatGPT',
    sections: [
      {
        blocks: [
          {
            type: 'media',
            media: [
              { type: 'image', src: '/images/projects/devices/missing-screen.png' },
              { type: 'image', src: '/images/projects/devices/voice-search.png' },
            ],
          },
        ],
      },
    ],
  },
  /* 5: a two-letter name and exactly one image */
  {
    ...ostrom,
    id: 'w5',
    slug: 'w5',
    name: 'Jo',
    homeCaption: 'a side project',
    sections: [
      {
        blocks: [{ type: 'media', media: { type: 'image', src: '/images/projects/ostrom/ev-stats.png' } }],
      },
    ],
  },
];

const fixtures = {
  demo,
  worst,
  empty: [] as Project[],
  one: [ostrom],
  many: [...demo, ...worst],
} satisfies Record<string, Project[]>;
type FixtureKey = keyof typeof fixtures;
const KEYS: { key: FixtureKey; label: string }[] = [
  { key: 'demo', label: 'Demo' },
  { key: 'worst', label: 'Worst case' },
  { key: 'empty', label: 'Empty' },
  { key: 'one', label: 'One' },
  { key: 'many', label: 'Many (8)' },
];

/* ── the toggle's state: the URL, so a reload keeps it ─────────── */
const EVENT = 'plush-data';
function subscribe(cb: () => void) {
  window.addEventListener('popstate', cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener('popstate', cb);
    window.removeEventListener(EVENT, cb);
  };
}
function readKey(): FixtureKey {
  const v = new URL(window.location.href).searchParams.get('data');
  return v && v in fixtures ? (v as FixtureKey) : 'demo';
}
function useFixtureKey(): FixtureKey {
  return useSyncExternalStore(subscribe, readKey, () => 'demo');
}
function setKey(k: FixtureKey) {
  const url = new URL(window.location.href);
  if (k === 'demo') url.searchParams.delete('data');
  else url.searchParams.set('data', k);
  window.history.replaceState(null, '', url);
  window.dispatchEvent(new Event(EVENT));
}

/** Plain chrome, bottom centre, out of the way: not part of the design. */
function DataToggle() {
  const current = useFixtureKey();
  return (
    <div
      role="radiogroup"
      aria-label="Home projects data"
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 16,
        transform: 'translateX(-50%)',
        zIndex: 1000,
        display: 'flex',
        gap: 2,
        padding: 3,
        borderRadius: 10,
        background: '#e4e4e7',
        font: '13px/1 system-ui, sans-serif',
        boxShadow: '0 1px 3px rgb(0 0 0 / 0.15)',
      }}
    >
      {KEYS.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={current === key}
          onClick={() => setKey(key)}
          style={{
            padding: '7px 12px',
            border: 0,
            borderRadius: 7,
            background: current === key ? '#fff' : 'transparent',
            color: '#18181b',
            font: 'inherit',
            cursor: 'pointer',
            boxShadow: current === key ? '0 1px 2px rgb(0 0 0 / 0.12)' : 'none',
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** A frame that crashes shows why, instead of taking the page down. */
class Crash extends Component<{ children: ReactNode; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (this.state.error) {
      return (
        <pre style={{ margin: 16, padding: 12, color: '#b91c1c', background: '#fef2f2', whiteSpace: 'pre-wrap', font: '12px/1.4 ui-monospace, monospace' }}>
          Crashed: {this.state.error.message}
        </pre>
      );
    }
    return this.props.children;
  }
}

function PileWith() {
  const key = useFixtureKey();
  return (
    <Crash resetKey={key}>
      <ProjectPile key={key} projects={fixtures[key]} onProjectClick={() => {}} style={{ padding: '24px 32px' }} />
    </Crash>
  );
}

function RingWith() {
  const key = useFixtureKey();
  return (
    <Crash resetKey={key}>
      <ProjectRing key={key} projects={fixtures[key]} onProjectClick={() => {}} style={{ height: '100%', padding: 16 }} />
    </Crash>
  );
}

const frame = (label: string, width: number, height: number, render: () => ReactNode): CanvasFrame => ({
  label,
  width,
  height,
  bare: true,
  render,
});

export const breakHomeProjects: CanvasEntry = {
  id: 'break-home-projects',
  title: 'Home projects — worst case (break-ui)',
  note: 'The pile and the ring fed the worst realistic projects. Flip the toggle at the bottom of the screen: Demo, Worst case (a long name and line, an unbreakable German compound, the real "More…" project with no caption and video-only media, Cyrillic with a 404 image, a two-letter name with one image), Empty, One, and Many (all eight). The choice stays in the URL (?data=…).',
  mount: () => <DataToggle />,
  frames: [
    frame('Pile — the home column (desktop)', 792, 480, () => <PileWith />),
    frame('Pile — 320px', 320, 520, () => <PileWith />),
    frame('Ring — phone', 375, 640, () => <RingWith />),
    frame('Ring — 320px', 320, 600, () => <RingWith />),
  ],
};
