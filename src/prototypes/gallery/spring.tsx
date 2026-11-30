'use client';

/* C · Spring. We own the motion instead of the browser.

   A sideways swipe moves the strip 1:1 under the fingers. Past one picture it
   stretches like rubber, and when the swipe ends it settles on a picture with
   a spring. One swipe is one picture, however hard the flick. It opens on the
   first picture with the next peeking in; the ones beside the one in view sit
   back a little. Drag with
   a mouse works too, and the sides click through like the others.

   Trackpad swipes arrive as `wheel` events with a sideways delta, and there is
   no "finger lifted" event, so a swipe is a run of wheel events that ends when
   none has come for a moment. */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControlsWithThen,
  type MotionValue,
} from 'motion/react';
import { GalleryShell, SAMPLE_ITEMS, Slide, useSideClick } from './shared';
import styles from './gallery.module.css';

export interface SpringGalleryProps {
  /** picture width, % of the window */
  width: number;
  /** picture height, % of its width (75 is 4:3). Taller crops the sides. */
  height: number;
  gap: number;
  /** how far the pictures beside the middle one sit back, 0 to 1 */
  dim: number;
  /** spring bounce, 0 is a plain ease */
  bounce: number;
  /** how much of each edge is a click target, % */
  zone: number;
  /** corner radius of the pictures, px */
  radius: number;
}

/** wheel events closer together than this belong to one swipe */
const SWIPE_GAP_MS = 90;
/** px per ms above which a swipe counts as a flick */
const FLICK_SPEED = 0.6;
/** how fast rubber tightens past the edge, px */
const RUBBER = 60;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Where the strip rests when picture `i` is first in view. The last ones
 *  stop at the end of the strip instead of leaving a gap. */
const restAt = (i: number, step: number, max: number) => -Math.min(i * step, max);

/** The picture whose resting place is closest to `x`. */
function nearest(x: number, step: number, max: number, n: number) {
  let best = 0;
  for (let i = 1; i < n; i++) {
    if (Math.abs(x - restAt(i, step, max)) < Math.abs(x - restAt(best, step, max))) best = i;
  }
  return best;
}

function Focus({
  i,
  x,
  step,
  max,
  dim,
  children,
}: {
  i: number;
  x: MotionValue<number>;
  step: number;
  max: number;
  dim: number;
  children: ReactNode;
}) {
  // 0 when this is the one in view, 1 a whole picture away or more
  const away = useTransform(x, (v) => Math.min(1, Math.abs(v - restAt(i, step, max)) / step));
  const opacity = useTransform(away, (d) => 1 - 0.55 * dim * d);
  const scale = useTransform(away, (d) => 1 - 0.06 * dim * d);
  return (
    <motion.div style={{ opacity, scale, flex: 'none', transformOrigin: 'left center' }}>
      {children}
    </motion.div>
  );
}

export function SpringGallery({ width, height, gap, dim, bounce, zone, radius }: SpringGalleryProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const [cw, setCw] = useState(0);
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();
  const n = SAMPLE_ITEMS.length;

  const sw = (cw * width) / 100;
  const step = sw + gap;
  const max = Math.max(0, n * sw + (n - 1) * gap - cw);

  const x = useMotionValue(0);
  const run = useRef<AnimationPlaybackControlsWithThen | null>(null);
  const idx = useRef(0);
  /** where the spring is heading, so quick clicks stack instead of repeating */
  const target = useRef(0);
  // what the non-React handlers need, kept current after every render
  const lay = useRef({ step, max, bounce, reduce });
  useLayoutEffect(() => {
    lay.current = { step, max, bounce, reduce };
  });

  // measure on mount, before the first paint, then follow the window
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    setCw(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setCw(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // keep the same picture in view when the window or the dials change the sizes
  useLayoutEffect(() => {
    if (step > 0) x.set(restAt(idx.current, step, max));
  }, [x, step, max]);

  useMotionValueEvent(x, 'change', (v) => {
    const { step: s, max: m } = lay.current;
    if (s <= 0) return;
    const i = nearest(v, s, m, n);
    idx.current = i;
    setIndex(i);
  });

  const settle = useCallback(
    (to: number, velocity = 0) => {
      target.current = to;
      run.current?.stop();
      run.current = animate(x, restAt(to, lay.current.step, lay.current.max), {
        type: 'spring',
        duration: lay.current.reduce ? 0.001 : 0.55,
        bounce: lay.current.bounce,
        velocity,
      });
    },
    [x],
  );

  const goTo = useCallback((i: number) => settle(clamp(i, 0, n - 1)), [settle, n]);
  const step1 = (d: number) => goTo(target.current + d);

  // ── trackpad: sideways wheel events are a swipe ───────────
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const g = { active: false, start: 0, peak: 0, last: 0, timer: 0 };

    const end = () => {
      g.active = false;
      const { step: s, max: m } = lay.current;
      const cur = x.get();
      let to = nearest(cur, s, m, n);
      if (g.peak > FLICK_SPEED) {
        const from = restAt(g.start, s, m);
        if (cur < from - 0.1 * s) to = Math.max(to, g.start + 1);
        if (cur > from + 0.1 * s) to = Math.min(to, g.start - 1);
      }
      settle(clamp(to, Math.max(0, g.start - 1), Math.min(n - 1, g.start + 1)));
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return; // pinch-zoom
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!g.active && !sideways) return; // a vertical scroll belongs to the page
      e.preventDefault();
      if (!sideways) return;

      const dx = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
      const { step: s, max: m } = lay.current;
      if (!g.active) {
        g.active = true;
        g.peak = 0;
        g.start = nearest(x.get(), s, m, n);
        target.current = g.start;
        g.last = e.timeStamp;
        run.current?.stop();
      }
      // the strip follows 1:1 between the picture before and the one after
      const maxX = restAt(Math.max(0, g.start - 1), s, m);
      const minX = restAt(Math.min(n - 1, g.start + 1), s, m);
      const cur = x.get();
      const out = cur > maxX ? cur - maxX : cur < minX ? minX - cur : 0;
      const pushing = (cur >= maxX && dx < 0) || (cur <= minX && dx > 0);
      x.set(cur - (pushing ? dx / (1 + out / RUBBER) : dx));

      const dt = Math.max(1, e.timeStamp - g.last);
      g.peak = Math.max(g.peak, Math.abs(dx) / dt);
      g.last = e.timeStamp;
      window.clearTimeout(g.timer);
      g.timer = window.setTimeout(end, SWIPE_GAP_MS);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.clearTimeout(g.timer);
    };
  }, [x, settle, n]);

  const { bind } = useSideClick({
    zone: zone / 100,
    canPrev: index > 0,
    canNext: index < n - 1,
    onPrev: () => step1(-1),
    onNext: () => step1(1),
  });

  const dragFrom = useRef(0);

  return (
    <GalleryShell
      items={SAMPLE_ITEMS}
      index={index}
      onPrev={() => goTo((target.current - 1 + n) % n)}
      onNext={() => goTo((target.current + 1) % n)}
    >
      <div
        ref={viewport}
        className={styles.viewport}
        style={{ '--radius': `${radius}px` } as CSSProperties}
        {...bind}
      >
        <motion.div
          className={styles.track}
          style={{ x, gap }}
          drag="x"
          dragMomentum={false}
          dragElastic={0.12}
          dragConstraints={{ left: -max, right: 0 }}
          onDragStart={() => {
            run.current?.stop();
            dragFrom.current = idx.current;
            target.current = idx.current;
          }}
          onDragEnd={(_, info) => {
            const { step: s, max: m } = lay.current;
            // where it would coast to, then at most one picture from where it began
            const to = nearest(x.get() + info.velocity.x / 4, s, m, n);
            const from = dragFrom.current;
            settle(clamp(to, Math.max(0, from - 1), Math.min(n - 1, from + 1)), info.velocity.x);
          }}
        >
          {SAMPLE_ITEMS.map((item, i) => (
            <Focus key={`${item.src}-${step}-${dim}`} i={i} x={x} step={step} max={max} dim={dim}>
              <Slide
                item={item}
                mount={Math.abs(i - index) <= 1}
                active={i === index}
                style={{ width: sw, aspectRatio: `100 / ${height}` }}
              />
            </Focus>
          ))}
        </motion.div>
      </div>
    </GalleryShell>
  );
}
