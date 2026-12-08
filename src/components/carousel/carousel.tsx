'use client';

/* Carousel — from Bencho (bencho.dev/blocks/carousel, MIT, bencho.dev/licence).
   Adapted for this project:
   - the cards come from `items` + `renderCard` instead of a SHOTS list of
     pictures, so N, the opening card and the angles follow the data;
   - `onActiveChange` / `onSelect` report which card is at the front and
     when the front card is clicked (or Enter is pressed);
   - the fixed stage is scaled to fit whatever box it is given (`.fit`),
     and the drag divides by that scale so a swipe still tracks the finger.
   The original comments are kept: they say why the numbers are what they are. */

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import styles from './carousel.module.css';

/** for reading "has this hydrated": there is nothing to subscribe to */
const noSubscribe = () => () => {};

/* ── inlined from lab/spring ──────────────────────── */
/* ── one spring, for everything that settles ───────────────
   The maths was already on this bench twice, copied by hand:
   Humidity's wheel and Brightness's column both accumulate
   velocity toward a target, damp it, and snap when both the
   delta and the velocity fall under 0.02. Two copies is a
   coincidence; five would be a policy, so it comes out here
   before the elastic blocks are written against it.

   Frames, not milliseconds. `dt` is expressed in sixtieths of
   a second and the damping is RAISED to it rather than
   multiplied by it, so a dropped frame decays the same amount
   of energy as the two frames it replaced. Multiplying is the
   version that makes a spring behave differently on a busy
   page, which is the hardest kind of bug to see.

   The loop parks itself the moment the value has settled. */

/* 0..100 into the two numbers a spring actually has.

   50 is what Humidity and Brightness were tuned at, which is
   the rule every elastic knob on this bench follows — see
   lab/motion. Turn the panel to the middle and nothing has
   changed.

   Both ends have to be usable, which is what fixes the range:
   at 0 it is slow and heavy and still arrives, at 100 it is
   quick with a visible overshoot, and nowhere in between does
   it ring for longer than it takes to read. */
/* The pair is chosen by DAMPING RATIO and then written back
   as stiffness and decay, because the ratio is the thing a
   person is actually setting and the two numbers on their own
   do not say what they add up to.

     zeta = -ln(d) / (2 * sqrt(k))

   The first version of this ran 0.06..0.26 stiffness against
   0.93..0.74 decay, which reads as a sensible spread and is
   not one: it puts zeta between 0.15 and 0.16 across the
   WHOLE range, so every setting overshot by about sixty per
   cent and the knob only changed how fast it did it.

     0   → zeta ~0.85, heavy, arrives without a ring
     50  → zeta ~0.41, near where Humidity and Brightness sit
     100 → zeta ~0.20, lively, two visible rebounds

   Both ends shippable, which is the constraint that fixed the
   numbers rather than taste. */
const springOf = (tune: number) => ({
  /* stiffness: how hard it is pulled toward the target */
  k: 0.08 + (tune / 100) * 0.16,
  /* decay, per frame: how much of the velocity survives */
  d: 0.62 + (tune / 100) * 0.2,
});

/* Live, not read once: a person can flip the setting mid-session,
   and the CSS half of this (`.float`) already follows it. The
   server snapshot is `false` so the first paint matches. */
const REDUCE = '(prefers-reduced-motion: reduce)';
const subscribeStill = (cb: () => void) => {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const useStillness = () =>
  useSyncExternalStore(
    subscribeStill,
    () => window.matchMedia(REDUCE).matches,
    () => false,
  );

/* ── inlined from lab/motion ──────────────────────── */
/* ── elastic, as numbers a person can hold ─────────────────
   The outside of every elastic knob is 0..100 and the inside
   is real units, and **50 is always what the component was
   already tuned to**. Turn every knob on the bench to the
   middle and nothing has changed.

   Both ends have to be shippable, which is the constraint
   that actually shapes these curves. The ranges below stop
   where the effect stops being the thing it is — a bar that
   moves in 40ms still reads as a bar snapping to a slot; one
   that moves in 20ms reads as broken. */

/* How long it takes, slower to faster, as a multiplier on
   whatever the component's own tuned duration is. 0 is a
   little over half again as slow, 100 is two and a half times
   as fast, 50 is exactly 1. */
const rate = (speed: number) => 1.6 - (speed / 100) * 1.2;

/* ══ Carousel ═════════════════════════════════════════════
   Cards on a turntable that drift at rest, give under the
   pointer, and can be swiped round.

   NOTHING EVER LEAVES THE FRAME, and that is the whole
   arrangement. A ring does not ask what happens to a card when
   it runs out of block. The cards go ROUND: out to one side,
   back and small, round to the other side, forward again. The
   furthest a card ever gets is the radius, which is a number
   this component chose, so there is no edge to treat and no
   box to put it in.

   IT IS THEREFORE ENDLESS. A ring has no first or last card,
   so the swipe never runs out and never rubber-bands. Swipe
   once and the front card shrinks and goes to the back while
   the next one comes forward — it falls out of the geometry
   rather than being animated on top of it.

   THE ANGLE IS NOT TAKEN MODULO ANYTHING. `turn` counts up
   and down without limit and the angle is `(i - turn) * step`.
   Wrapping it to 0..360 would send a card the long way round
   the moment it crossed the seam, which is the one visible bug
   this arrangement can have.

   THREE MOTIONS, THREE ELEMENTS, ONE TRANSFORM EACH. The slot
   carries where the card is on the ring, the floater carries
   the drift, the card carries the tilt. They are nested rather
   than composed into one string because they are owned by
   three different things — the drag, a CSS animation and a
   pair of springs — and a single element cannot be written by
   three authors without one of them losing. */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/* `turn` is unbounded; this is the card index it puts in front */
const wrap = (i: number, n: number) => ((i % n) + n) % n;

/* the card is near a 2:3 picture ratio — 206x292 is 0.705, so
   `cover` trims a few per cent off the height. */
const CARD_W = 206;
const CARD_H = 292;

/* ── the frame, and it is only a frame ─────────────────────
   No box, no clip, no mask.

   ── SIZED FOR THE DEFAULT, NOT FOR THE EXTREMES ───────────
   476x340 is the shipping ring plus about eighteen pixels of
   margin. Sized to hold the widest the knobs can make the ring
   it came to 520x404, which at the shipping arrangement is
   dead space the layout pays for: a block is fitted to its
   column by its bounding BOX, so air inside the box is the
   block being drawn smaller.

   What it costs: at the far corners of the knobs the ring
   paints a little outside the frame. Nothing clips, so it
   simply overlaps the padding around it.

   Fixed at these two numbers, because a frame that grew with
   a knob would rescale the whole block every time one moved —
   here the `.fit` wrapper scales it to its box instead. */
const STAGE_W = 476;
const STAGE_H = 340;

const ORBIT = 138;
/* ── how much smaller the back of the ring is ──────────────
   Read as a percentage of the way to half size: 100 puts the
   card at the back at 0.5, which is where this sits. The knob
   runs to 150 — 0.25. */
const DEPTH = 100;
const DEPTH_MAX = 150;
const CORNER = 20;
const FLOAT = 15;
const SINK = 50;
const SETTLE = 50;

/* ── how far back the ring leans ───────────────────────────
   A card at the back sits this much higher than one at the
   front. Scale alone says smaller, which the eye can read as
   further away OR as literally smaller; a card that also
   rides UP as it recedes is unmistakably going back, because
   that is what a ring seen from slightly above does. */
const LEAN = 38;

/* how many px of drag turn the ring one position */
const PULL = 140;

/* how far ahead of the release the throw looks, in ms of
   travel. It is what makes a short fast flick move a card:
   without it a swipe is judged on distance alone and a quick
   one that barely moved counts for nothing. */
const TOSS = 150;
/* and how many it may skip. A flick can carry two; past that
   the ring blurs and you have lost your place on it. */
const MOST = 2;

/* a swipe or a tap on a side card settles in BASE ms; an arrow key
   is a keyboard action and answers in KEY. Both are scaled by the
   `settle` knob. Reduced motion shortens them to a calm 200. */
const BASE = 500;
const KEY = 360;
const CALM = 200;

/* ── every card sits at its own angle ──────────────────────
   Numbers that are not a pattern: no two the same, no
   symmetry to spot, and they do not alternate. A ring where
   the angles went -4, +4, -4, +4 is an arrangement somebody
   made; numbers that are merely different are a handful of
   photographs somebody put down. */
const ANGLE = [-4.2, 2.6, -1.4, 3.8, 1.7];

/* the drift's periods, deliberately awkward so no two cards
   are ever doing the same thing. See the note in the CSS. */
const PERIOD = [4.7, 5.9, 6.7, 5.3, 7.1, 6.1];

type Spot = { x: number; y: number; s: number; z: number };

/* ── where a card sits, given where the ring is ────────────
   ONE function, read by the first paint and by the drag both.
   The drag writes transforms straight to the nodes — a render
   per pointermove and the ring visibly trails the finger — so
   there are two callers, and if they were two pieces of code
   they would drift apart the first time the geometry changed.

   `f` is the whole of it: 1 at the front, 0 at the back, and
   it drives the size, the lean and the paint order together. */
const spotOf = (
  i: number,
  turn: number,
  n: number,
  orbit: number,
  depth: number,
): Spot => {
  const th = (i - turn) * ((Math.PI * 2) / n);
  const f = (Math.cos(th) + 1) / 2;
  return {
    x: Math.sin(th) * orbit,
    y: -(1 - f) * LEAN,
    s: mix(1 - clamp(depth, 0, DEPTH_MAX) / 200, 1, f),
    /* ── paint order is a z-index, by hand ──────────────
       Everything here is 2D — scale and offset, not
       translateZ — so nothing sorts itself. `f` already
       knows which is nearer. */
    z: Math.round(f * 100),
  };
};

const write = (el: HTMLElement, sp: Spot, angle: number) => {
  /* NO OPACITY IS WRITTEN HERE. Fading with distance meant
     dragging dimmed and lit every card — the whole block pulsed
     on a gesture that should only move things round. */
  el.style.transform = `translate(-50%, -50%) translate(${sp.x.toFixed(2)}px, ${sp.y.toFixed(2)}px) rotate(${angle}deg) scale(${sp.s.toFixed(4)})`;
  el.style.zIndex = String(sp.z);
};

const out = (t: number) => 1 - (1 - t) ** 4;

export interface CarouselProps<T> {
  items: T[];
  getKey: (item: T, index: number) => string;
  /** What fills each card (under the press sheen). */
  renderCard: (item: T, index: number) => ReactNode;
  /** Accessible name for a card. */
  getLabel?: (item: T, index: number) => string;
  /** Index of the card at the front on first paint. */
  opensOn?: number;
  /** How many places the ring has, at least the number of cards. With fewer
   *  cards than places (two cards on a ring of three) some places stay empty,
   *  so the ring is no longer endless: it stops at the first and last card,
   *  the way a row would, and gives a little past the ends. */
  slots?: number;
  /** Fires when a different card reaches the front (not on mount). */
  onActiveChange?: (index: number) => void;
  /** Click on the front card, or Enter with the ring focused. */
  onSelect?: (index: number) => void;
  /** how far out to the sides the ring reaches, in px */
  orbit?: number;
  /** how much smaller the back of the ring is, 0..150 */
  depth?: number;
  corner?: number;
  /** how much they drift at rest, 0..100 — 0 is a still ring */
  float?: number;
  /** how deep the pointer presses, 0..100 */
  sink?: number;
  /** how quickly a swipe settles, 0..100 */
  settle?: number;
  /** seconds for one whole turn of the ring; 0 is off */
  spin?: number;
  /** Upper bound for the fit-to-box scale. */
  maxScale?: number;
  /** No clip, no shadow, no press sheen: the card face draws its own edge. */
  bare?: boolean;
  /** A shadow of your own, drawn behind each card (it rides the ring and the drift). When set, the card's built-in shadow is off. */
  renderShadow?: (item: T, index: number) => ReactNode;
  /** Screen-reader instructions for the ring. */
  hint?: string;
  className?: string;
}

export function Carousel<T>({
  items,
  getKey,
  renderCard,
  getLabel,
  opensOn = 0,
  slots: places,
  onActiveChange,
  onSelect,
  orbit = ORBIT,
  depth = DEPTH,
  corner = CORNER,
  float = FLOAT,
  sink = SINK,
  settle = SETTLE,
  spin = 0,
  maxScale = 2,
  bare = false,
  renderShadow,
  hint = 'Left and right arrow keys turn the ring. Enter opens the front project.',
  className,
}: CarouselProps<T>) {
  const still = useStillness();
  const n = Math.max(1, items.length);
  const ring = Math.max(n, places ?? n);
  /* empty places on the ring: it is bounded, not endless */
  const bounded = ring > n;
  /* px of drag per card-step. A step moves the front card about
     orbit * 2π / n px sideways, so that is the distance the finger
     must cover for the card to stay under it — 140 was right for five
     cards and made three run at twice the finger. */
  const pull = Math.max(PULL, (orbit * Math.PI * 2) / ring);

  const fitRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const scaleRef = useRef(1);

  const slots = useRef<(HTMLDivElement | null)[]>([]);
  /* ── where the ring is, and it is a REF ──────────────────
     A continuous position in card-steps. It changes every
     frame of a drag, which is exactly the value that must not
     be state — React renders when a knob moves, the ring is
     painted. It is NOT clamped and NOT wrapped. */
  const turn = useRef(opensOn);
  const front = useRef(wrap(opensOn, n));
  const raf = useRef(0);
  /* where the ring is HEADING, not where it is. Key presses add to
     this, so three quick arrows are three steps even though the
     first glide has barely left. */
  const goal = useRef(opensOn);
  const gliding = useRef(false);
  const dragScale = useRef(1);
  /* The hint's id goes on only once hydration is done. A generated id comes
     from the component's place in the tree, and React sometimes counts that
     place differently while hydrating a page than the server did, which is a
     hydration error on about one load in five. */
  const generated = useId();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const hintId = hydrated ? generated : undefined;
  const drag = useRef<{
    x0: number;
    t0: number;
    last: number;
    t: number;
    vx: number;
    moved: boolean;
    hit: number | null;
  } | null>(null);
  const [held, setHeld] = useState(false);

  const onActiveRef = useRef(onActiveChange);
  useLayoutEffect(() => {
    onActiveRef.current = onActiveChange;
  }, [onActiveChange]);

  const paint = useCallback(() => {
    const now = bounded
      ? clamp(Math.round(turn.current), 0, n - 1)
      : wrap(Math.round(turn.current), n);
    slots.current.forEach((el, i) => {
      if (!el) return;
      write(el, spotOf(i, turn.current, ring, orbit, depth), ANGLE[i % ANGLE.length]);
      /* the focus ring rides on the front card, so it is marked here */
      const v = i === now ? 'true' : 'false';
      if (el.dataset.front !== v) el.dataset.front = v;
    });
    /* report the front card as it changes — during a drag too,
       so whatever reads it keeps up with the finger */
    if (now !== front.current) {
      front.current = now;
      onActiveRef.current?.(now);
    }
  }, [n, ring, bounded, orbit, depth]);

  /* placed on mount, and again whenever a knob changes the
     arithmetic under it */
  useLayoutEffect(paint, [paint]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /* ── fit the fixed stage to the box it was given ─────────── */
  useLayoutEffect(() => {
    const el = fitRef.current;
    if (!el) return;
    const measure = () => {
      /* layout size, not the bounding rect: an ancestor's transform
         (the entrance scale, a zoomable board) must not be counted
         twice */
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (!width || !height) return;
      /* --stage-crop (stage units, set in CSS): empty frame either side of
         the outer cards that the box leaves out, so the ring itself, not the
         air round it, spans the box. Read here so a media query can set it. */
      const crop =
        parseFloat(getComputedStyle(el).getPropertyValue('--stage-crop')) || 0;
      const s = Math.min(width / (STAGE_W - 2 * crop), height / STAGE_H, maxScale);
      scaleRef.current = s;
      setScale(s);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [maxScale]);

  /* ── the ring turning itself ─────────────────────────────
     Its own frame loop and its own handle, deliberately not
     `raf` — that one belongs to the settle after a swipe. Held
     pauses it. */
  useEffect(() => {
    if (!spin || still || held || bounded) return;
    let id = 0;
    let prev = 0;
    const step = (t: number) => {
      /* n cards over `spin` seconds is one whole revolution */
      /* a glide owns `turn` while it runs; the spin picks up when it lands */
      if (prev && !gliding.current) turn.current += ((t - prev) / 1000) * (n / spin);
      prev = t;
      paint();
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [spin, still, held, bounded, paint, n]);

  /* ── the settle ──────────────────────────────────────────
     Quart-out from wherever the ring currently is to a whole
     position. It reads its start from the live value rather
     than from where the drag began, so a second swipe during
     one turns the ring further instead of snapping it back. */
  const glide = (target: number, base = BASE) => {
    const to = bounded ? clamp(target, 0, n - 1) : target;
    cancelAnimationFrame(raf.current);
    goal.current = to;
    const from = turn.current;
    if (from === to) {
      gliding.current = false;
      paint();
      return;
    }
    /* reduced motion is gentler, not zero: a hard jump across three
       cards is the more disorienting of the two */
    const ms = still ? CALM : base * rate(clamp(settle, 0, 100));
    const t0 = performance.now();
    gliding.current = true;
    const tick = (now: number) => {
      /* `t0` was read in an event handler and can be later than the
         frame's own timestamp — a negative p would move backwards */
      const p = clamp((now - t0) / ms, 0, 1);
      turn.current = mix(from, to, out(p));
      paint();
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else gliding.current = false;
    };
    raf.current = requestAnimationFrame(tick);
  };

  const go = (d: number) =>
    glide((gliding.current ? goal.current : Math.round(turn.current)) + d, KEY);

  /* the shortest way round to put card `i` at the front */
  const bring = (i: number) => {
    if (bounded) {
      glide(i, BASE);
      return;
    }
    const at = Math.round(turn.current);
    let d = wrap(i - at, n);
    if (d > n / 2) d -= n;
    glide(at + d, BASE);
  };

  const down = (e: React.PointerEvent) => {
    cancelAnimationFrame(raf.current);
    /* catching a moving ring must not count as a tap on a card */
    const wasGliding = gliding.current;
    gliding.current = false;
    goal.current = Math.round(turn.current);
    const box = fitRef.current;
    dragScale.current =
      (scaleRef.current || 1) *
      (box && box.clientWidth ? box.getBoundingClientRect().width / box.clientWidth : 1);
    /* which card was under the pointer, read now — once the
       track captures the pointer every later event targets it */
    const hitEl = (e.target as HTMLElement).closest<HTMLElement>('[data-card-index]');
    drag.current = {
      x0: e.clientX,
      t0: turn.current,
      last: e.clientX,
      t: e.timeStamp,
      vx: 0,
      moved: wasGliding,
      hit: hitEl ? Number(hitEl.dataset.cardIndex) : null,
    };
    setHeld(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* not a live pointer */
    }
  };

  const move = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    /* the stage is drawn scaled, so screen pixels are divided
       back into stage pixels before they turn the ring */
    const s = dragScale.current || 1;
    const dx = (e.clientX - g.x0) / s;
    if (!g.moved && Math.abs(dx) > 3) g.moved = true;

    /* px per ms, smoothed against the previous reading so one
       jittery frame cannot fake a flick — and measured from
       the LAST position rather than from the grab, because the
       speed at release is the only part of a swipe that says
       how far it meant to go */
    const dt = Math.max(1, e.timeStamp - g.t);
    g.vx = (g.vx + (e.clientX - g.last) / s / dt) / 2;
    g.last = e.clientX;
    g.t = e.timeStamp;

    /* ── no rubber band, because there is no end ─────────
       A ring has no first or last card, so the drag is a plain
       one-to-one and keeps going as long as you do. */
    const raw = g.t0 - dx / pull;
    /* with empty places there are ends: a little give past them, no more */
    turn.current = bounded
      ? raw < 0
        ? raw * 0.3
        : raw > n - 1
          ? n - 1 + (raw - (n - 1)) * 0.3
          : raw
      : raw;
    paint();
  };

  const up = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    drag.current = null;
    setHeld(false);
    /* a finger that rested before it lifted is not throwing anything */
    if (e.timeStamp - g.t > 80) g.vx = 0;
    /* a press that never moved is a click: the front card
       opens, any other card is brought round to the front */
    if (!g.moved) {
      if (g.hit == null) return;
      if (g.hit === front.current) onSelect?.(g.hit);
      else bring(g.hit);
      return;
    }
    /* where it would come to rest if it kept going, capped so
       a hard flick cannot spin the ring past where you can
       follow it */
    const carry = clamp((-g.vx * TOSS) / pull, -MOST, MOST);
    const to = Math.round(turn.current + carry);
    glide(to);
  };

  /* the browser took the gesture (a vertical scroll started): settle,
     and above all do not read it as a tap */
  const cancel = () => {
    if (!drag.current) return;
    drag.current = null;
    setHeld(false);
    glide(Math.round(turn.current), BASE);
  };

  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(front.current);
      return;
    }
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    go(d);
  };

  const r = clamp(corner, 0, 40);

  return (
    <div ref={fitRef} className={[styles.fit, className].filter(Boolean).join(' ')}>
      <div
        className={styles.car}
        style={{
          width: STAGE_W,
          height: STAGE_H,
          transform: `translate(-50%, -50%) scale(${scale.toFixed(4)})`,
        }}
      >
        <div
          className={styles.track}
          data-held={held}
          role="group"
          aria-label="Projects"
          aria-roledescription="carousel"
          aria-describedby={hintId}
          tabIndex={0}
          onKeyDown={key}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
        >
          {items.map((item, i) => (
            <div
              key={getKey(item, i)}
              ref={(el) => {
                slots.current[i] = el;
              }}
              className={styles.slot}
              style={{ width: CARD_W, height: CARD_H }}
              data-card-index={i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${getLabel?.(item, i) ?? `Card ${i + 1}`}, ${i + 1} of ${n}`}
            >
              {/* ── the drift ─────────────────────────────────
                  Its own element, so the keyframes own this
                  transform outright and neither the ring nor the
                  tilt ever writes it. The period is per card and
                  the amplitudes are the knob. */}
              <div
                className={styles.float}
                style={{
                  /* at Float 0 the keyframes come off rather than
                     running at zero amplitude — one of them holds a
                     compositor layer per card for a motion the knob
                     has just turned off. */
                  animationName: float <= 0 ? 'none' : undefined,
                  animationDuration: `${PERIOD[i % PERIOD.length]}s`,
                  ['--lift' as string]: `${((clamp(float, 0, 100) / 100) * 16).toFixed(2)}px`,
                  ['--sway' as string]: `${((clamp(float, 0, 100) / 100) * 1.4).toFixed(2)}deg`,
                }}
              >
                {renderShadow?.(item, i)}
                <Card
                  corner={r}
                  sink={sink}
                  noShadow={!!renderShadow}
                  /* a card under a finger that is turning the
                     ring is not being pressed, it is being
                     carried — and two gestures fighting for one
                     transform is the one way this can look
                     broken */
                  off={held || still}
                  bare={bare}
                >
                  {renderCard(item, i)}
                </Card>
              </div>
            </div>
          ))}
        </div>
        <span id={hintId} className={styles.srOnly}>
          {hint}
        </span>
      </div>
    </div>
  );
}

/* ── one card, and the press is its own ───────────────────
   A component per card rather than a loop, because the tilt is
   a pair of springs and a hook cannot be called n times from
   the parent. It costs nothing at rest: a spring at its target
   runs no loop at all. */
function Card({
  children,
  corner,
  sink,
  off,
  bare,
  noShadow,
}: {
  children: ReactNode;
  corner: number;
  sink: number;
  off: boolean;
  bare: boolean;
  noShadow: boolean;
}) {
  const skin = useRef<HTMLDivElement | null>(null);
  const sheen = useRef<HTMLSpanElement | null>(null);
  const still = useStillness();

  /* ── the state, and there is only this ───────────────────
     Where the pointer is, as -1..1 on each axis, sprung. The
     spring is on the POSITION rather than on the rotation, so
     the transform and both gradients are three readings of one
     number instead of three things animating toward the same
     place.

     It is all refs and direct style writes. As state it was three
     re-renders a frame, restarted by every pointermove, plus a
     gradient repaint — for a thing that only ever touches two
     style properties. */
  const aim = useRef({ x: 0, y: 0, on: false });
  const cur = useRef({ x: 0, y: 0, lit: 0 });
  const vel = useRef({ x: 0, y: 0, lit: 0 });
  const raf = useRef(0);
  const dead = useRef(off || still);

  const deep = clamp(sink, 0, 100) / 100;

  const apply = useCallback(() => {
    const el = skin.current;
    if (!el) return;
    const { x, y, lit } = cur.current;
    const max = deep * 13;
    /* IT SINKS, IT DOES NOT LIFT. The point you are over goes
       AWAY and the far side comes up, so the card is being
       touched rather than displayed. translateZ FIRST, so the
       retreat is measured in the room's axes rather than in the
       card's own. */
    el.style.transform = `translateZ(${(-10 * deep * lit).toFixed(2)}px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`;
    const s = sheen.current;
    if (!s) return;
    /* the pointer in the card's own terms, as a PERCENTAGE, so
       the gradients land in the same place at any drawn scale */
    const px = ((x + 1) / 2) * 100;
    const py = ((y + 1) / 2) * 100;
    const dark = deep * 0.9 * lit;
    /* the rim is a hint, not a highlight: any brighter and a
       white wash slides across the picture and reads as a sheen
       laid ON it rather than as the far edge of a dented surface
       catching light */
    const rim = deep * 0.3 * lit;
    s.style.backgroundImage = `radial-gradient(44% 36% at ${px.toFixed(1)}% ${py.toFixed(1)}%, rgba(9, 14, 28, ${dark.toFixed(3)}) 0%, rgba(9, 14, 28, 0) 100%), radial-gradient(54% 44% at ${(100 - px).toFixed(1)}% ${(100 - py).toFixed(1)}%, rgba(255, 255, 255, ${rim.toFixed(3)}) 0%, rgba(255, 255, 255, 0) 100%)`;
  }, [deep]);

  /* one frame loop per card, parked the moment everything settles.
     Damping ratio about 0.7 (tune 15): alive, not rubbery, and it
     does not wobble every time the pointer wanders in. */
  const run = useCallback(() => {
    if (raf.current) return;
    const { k, d } = springOf(15);
    let prev = 0;
    const tick = (t: number) => {
      const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1;
      prev = t;
      const live = aim.current.on && !dead.current;
      const goal = { x: live ? aim.current.x : 0, y: live ? aim.current.y : 0, lit: live ? 1 : 0 };
      let settled = true;
      for (const key of ['x', 'y', 'lit'] as const) {
        vel.current[key] += (goal[key] - cur.current[key]) * k * dt;
        vel.current[key] *= Math.pow(d, dt);
        cur.current[key] += vel.current[key] * dt;
        if (Math.abs(goal[key] - cur.current[key]) < 0.004 && Math.abs(vel.current[key]) < 0.004) {
          cur.current[key] = goal[key];
          vel.current[key] = 0;
        } else {
          settled = false;
        }
      }
      apply();
      raf.current = settled ? 0 : requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [apply]);

  useEffect(() => {
    dead.current = off || still;
    run();
  }, [off, still, run]);

  useEffect(() => {
    apply();
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [apply]);

  const track = (e: React.PointerEvent) => {
    const el = skin.current;
    if (!el || dead.current) return;
    const b = el.getBoundingClientRect();
    aim.current = {
      x: clamp(((e.clientX - b.left) / b.width) * 2 - 1, -1, 1),
      y: clamp(((e.clientY - b.top) / b.height) * 2 - 1, -1, 1),
      on: true,
    };
    run();
  };

  const leave = () => {
    aim.current.on = false;
    run();
  };

  return (
    <div
      ref={skin}
      className={styles.card}
      onPointerMove={track}
      /* `out` with a containment test rather than `leave` — a
         pointer that walks off carrying `relatedTarget: null`
         gets no synthesised leave from React, and the card would
         stay sunk under a cursor that had gone. */
      onPointerOut={(e) => {
        const el = skin.current;
        const to = e.relatedTarget as Node | null;
        if (!el || !to || !el.contains(to)) leave();
      }}
      onPointerCancel={leave}
      style={{
        borderRadius: corner,
        overflow: bare ? 'visible' : undefined,
        /* ── ONE SHADOW, AND IT DOES NOT MOVE ─────────────
           A shadow that tightened as the card sank was the honest
           physics, and on several cards it read as the ring
           flickering. The dent and the rim say the card went
           back; the shadow only has to say it is off the ground. */
        boxShadow:
          bare || noShadow ? 'none' : '0 12px 28px -10px rgba(var(--shadow-rgb), 0.28)',
      }}
    >
      {children}
      {/* the dent, and the rim opposite it. The shadow pools
          where the surface is deepest, which is under the
          pointer, and the light catches the far edge that has
          risen — so the two are placed at mirrored points. */}
      {!bare && (
        <span
          ref={sheen}
          className={styles.sheen}
          aria-hidden="true"
          /* soft-light, so the dent deepens colour without painting a flat
             black patch: on white it does nothing, on a colour it only shades
             it, and the rim lifts instead of washing out */
          style={{ borderRadius: corner, mixBlendMode: 'soft-light' }}
        />
      )}
    </div>
  );
}
