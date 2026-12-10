'use client';

/* A sideways gallery for a project's pictures and videos.

   The browser's own horizontal scroller with scroll-snap, so a finger on a
   phone or iPad is the real touch scroll, always landing on a picture. On a trackpad a sideways swipe is
   sped up (1.5x): snapping is held off while it runs, then a spring settles
   onto a picture. The arrows, the caption's counter and a click on the left or
   right edge (mouse only) glide with the same spring. It does not wrap: asked
   to go past either end, the pictures give a little and spring back.

   It only moves pictures. What a slide shows, and the caption under it, belong
   to the caller: `renderSlide` draws a slide, and `index` / `onIndexChange` let
   the caller keep its caption in step with the scroll. Only the pictures next
   to the one in view are asked to load. */

import {
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { GallerySettingsContext } from './settings';
import { useSideClick } from './use-side-click';
import styles from './media-gallery.module.css';

/** on a narrow gallery it gives no more than this share of the width */
const BOUNCE_MAX_SHARE = 0.06;
/** wheel events closer together than this belong to one swipe */
const SWIPE_GAP_MS = 110;
/** this long without a scroll, with no finger down, and the pictures have landed */
const LANDED_MS = 120;

export interface MediaGalleryHandle {
  goTo: (index: number) => void;
}

export interface SlideState {
  /** this picture is the one in view or right next to it: load it */
  mount: boolean;
  /** it has been mounted before: an image can stay, so it does not flash back */
  seen: boolean;
  /** it is the one in view: a video plays only now */
  active: boolean;
}

export interface MediaGalleryProps {
  count: number;
  /** the picture in view, kept by the caller so its caption can follow */
  index: number;
  onIndexChange: (index: number) => void;
  /** the picture it has come to rest on, or has just been sent to by a click:
   *  for what should not change under a finger */
  onLand?: (index: number) => void;
  renderSlide: (index: number, state: SlideState) => ReactNode;
  ref?: Ref<MediaGalleryHandle>;
}

function GallerySlide({
  i,
  index,
  renderSlide,
}: {
  i: number;
  index: number;
  renderSlide: MediaGalleryProps['renderSlide'];
}) {
  const mount = Math.abs(i - index) <= 1;
  const [seen, setSeen] = useState(false);
  if (mount && !seen) setSeen(true);
  return (
    <div className={styles.slide}>{renderSlide(i, { mount, seen, active: i === index })}</div>
  );
}

export function MediaGallery({
  count,
  index,
  onIndexChange,
  onLand,
  renderSlide,
  ref,
}: MediaGalleryProps) {
  const { touchSnap, mouseSnap, onePerSwipe, gap, speed, settleMs, pull, zone, bounce } =
    useContext(GallerySettingsContext);
  const { distance, outMs, backMs } = bounce;
  const scroller = useRef<HTMLDivElement>(null);
  const run = useRef<{ stop: () => void } | null>(null);
  /** where a click has sent it, so a second click goes on from there */
  const heading = useRef<number | null>(null);
  const reduce = useReducedMotion();

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el || el.children.length < 2) return null;
    // fractional sizes: whole pixels drift by a couple of px across a few pictures
    const a = el.children[0].getBoundingClientRect();
    const b = el.children[1].getBoundingClientRect();
    return { el, step: b.left - a.left, max: el.scrollWidth - el.clientWidth };
  }, []);

  const indexAt = useCallback(
    (m: { el: HTMLElement; step: number; max: number }) => {
      const i = m.el.scrollLeft >= m.max - 1 ? count - 1 : Math.round(m.el.scrollLeft / m.step);
      return Math.min(count - 1, Math.max(0, i));
    },
    [count],
  );

  // a finger, a trackpad swipe, the browser's snap and our spring all show up
  // as scrolling, so "landed" is simply: it has stopped, and nothing holds it
  const touching = useRef(false);
  const landing = useRef(0);
  const land = useCallback(() => {
    window.clearTimeout(landing.current);
    landing.current = window.setTimeout(() => {
      const m = measure();
      // a glide says for itself when it is there
      if (m && !touching.current && !run.current) onLand?.(indexAt(m));
    }, LANDED_MS);
  }, [measure, indexAt, onLand]);
  useEffect(() => () => window.clearTimeout(landing.current), []);

  const onScroll = useCallback(() => {
    const m = measure();
    if (!m) return;
    onIndexChange(indexAt(m));
    land();
  }, [measure, indexAt, onIndexChange, land]);

  const onTouchEnd = (e: React.TouchEvent) => {
    if (e.targetTouches.length) return;
    touching.current = false;
    land(); // let go while already still, no scroll follows
  };

  // keep the counter right when the window or the picture size changes
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(onScroll);
    ro.observe(el);
    return () => ro.disconnect();
  }, [onScroll]);

  /** stop a settle in progress and give the browser its snapping back */
  const stopSettle = useCallback(() => {
    run.current?.stop();
    run.current = null;
    if (scroller.current) scroller.current.style.scrollSnapType = ''; // the stylesheet's
  }, []);

  /** glide the scroller to `left` with a spring, snapping held off meanwhile */
  const glideTo = useCallback(
    (left: number) => {
      const el = scroller.current;
      if (!el) return;
      run.current?.stop();
      el.style.scrollSnapType = 'none';
      run.current = animate(el.scrollLeft, left, {
        type: 'spring',
        duration: reduce ? 0.001 : settleMs / 1000,
        bounce: 0,
        onUpdate: (v) => {
          el.scrollLeft = v;
          // as good as there: the spring takes a while over its last pixel
          if (Math.abs(left - v) < 2) {
            const m = measure();
            if (m) onLand?.(indexAt(m));
          }
        },
        onComplete: () => {
          run.current = null;
          heading.current = null;
          el.style.scrollSnapType = '';
        },
      });
    },
    [reduce, settleMs, measure, indexAt, onLand],
  );

  /** no picture that way: give a little and spring back, as iPadOS does at
   *  the end of a scroll. `dir` is where the pictures move, 1 is rightwards.
   *  A transform, since a scroller cannot be scrolled past its end. */
  const bouncing = useRef<Animation | null>(null);
  const nudge = useCallback(
    (dir: 1 | -1) => {
      const el = scroller.current;
      if (!el || reduce) return;
      // pick up from where a bounce in progress has got to, so a second tap does not jump
      const from = new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
      bouncing.current?.cancel();
      const to = dir * Math.min(distance, el.clientWidth * BOUNCE_MAX_SHARE);
      bouncing.current = el.animate(
        [
          { transform: `translateX(${from}px)`, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
          {
            transform: `translateX(${to}px)`,
            offset: outMs / (outMs + backMs),
            easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
          },
          { transform: 'translateX(0px)' },
        ],
        { duration: outMs + backMs },
      );
    },
    [reduce, distance, outMs, backMs],
  );

  const goTo = useCallback(
    (i: number) => {
      const m = measure();
      if (!m) return;
      // a bounce only at a real end: left between two pictures, the arrow finishes the move
      if (i < 0 && m.el.scrollLeft <= 1) return nudge(1);
      if (i > count - 1 && m.el.scrollLeft >= m.max - 1) return nudge(-1);
      const target = Math.min(Math.max(i, 0), count - 1);
      heading.current = target;
      onLand?.(target); // a click has already chosen: say so at once
      glideTo(Math.min(target * m.step, m.max));
    },
    [measure, count, glideTo, nudge, onLand],
  );

  useImperativeHandle(ref, () => ({ goTo }), [goTo]);

  // ── trackpad: a faster swipe ──────────────────────────────
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let active = false;
    let timer = 0;

    const end = () => {
      active = false;
      // an arrow or edge click since the swipe has chosen a picture: leave its glide be
      if (heading.current != null) return;
      const m = measure();
      if (!m) {
        stopSettle();
        return;
      }
      const target = Math.min(indexAt(m) * m.step, m.max);
      if (Math.abs(el.scrollLeft - target) <= (pull / 100) * (m.step / 2)) {
        onLand?.(indexAt(m)); // the swipe is over and its picture chosen
        glideTo(target);
      } else stopSettle();
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return; // pinch-zoom
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!active && !sideways) return; // a vertical scroll belongs to the page
      e.preventDefault();
      if (!sideways) return;
      if (!active) {
        active = true;
        run.current?.stop();
        run.current = null;
        heading.current = null; // the hand has taken over
        el.style.scrollSnapType = 'none';
      }
      const dx = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
      el.scrollLeft += dx * speed;
      window.clearTimeout(timer);
      timer = window.setTimeout(end, SWIPE_GAP_MS);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.clearTimeout(timer);
      stopSettle();
    };
  }, [measure, indexAt, glideTo, stopSettle, speed, pull, onLand]);

  const bind = useSideClick({
    zone: zone / 100,
    onPrev: () => goTo((heading.current ?? index) - 1),
    onNext: () => goTo((heading.current ?? index) + 1),
  });

  return (
    <div className={styles.viewport} {...bind}>
      <div
        ref={scroller}
        className={styles.scroller}
        onScroll={onScroll}
        // a finger or pen takes hold of the pictures; a mouse press cannot move
        // them, so it leaves a glide to finish where it was going
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse') stopSettle();
        }}
        onTouchStart={() => {
          touching.current = true;
          heading.current = null;
        }}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        data-touch-snap={touchSnap}
        data-mouse-snap={mouseSnap}
        data-one-per-swipe={onePerSwipe || undefined}
        style={{ gap }}
      >
        {Array.from({ length: count }, (_, i) => (
          <GallerySlide key={i} i={i} index={index} renderSlide={renderSlide} />
        ))}
      </div>
    </div>
  );
}
