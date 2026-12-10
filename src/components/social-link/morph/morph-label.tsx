'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { TextMorph } from 'torph/react';
import { EASE_OUT_QUINT, SPRING_THUMBNAIL_HOVER } from '@/config/animations';
import { MORPHS, type Morph } from './morphs';
import { draw, drawFixed, drawSurprise, type SignSet } from './signs';
import styles from './morph.module.css';

/** how emoji take the colour: not at all, through them, or filling their shape */
export type EmojiMask = 'off' | 'foil' | 'fill';

/** how the highlight comes in behind the symbols */
export type Highlight = 'off' | 'plate' | 'wipe' | 'rise';
export type HighlightSpring = 'cards' | 'springy' | 'bouncy';

/* where each starts from; `plate` grows into place as a card's plate does,
   from further back since it is so much smaller */
const AWAY: Record<Highlight, { scaleX: number; scaleY: number }> = {
  off: { scaleX: 1, scaleY: 1 },
  plate: { scaleX: 0.8, scaleY: 0.8 },
  wipe: { scaleX: 0, scaleY: 1 },
  rise: { scaleX: 1, scaleY: 0 },
};
const ORIGIN: Record<Highlight, { originX: number; originY: number }> = {
  off: { originX: 0.5, originY: 0.5 },
  plate: { originX: 0.5, originY: 0.5 },
  wipe: { originX: 0, originY: 0.5 },
  rise: { originX: 0.5, originY: 1 },
};
const SPRINGS = {
  cards: SPRING_THUMBNAIL_HOVER,
  springy: { type: 'spring', visualDuration: 0.25, bounce: 0.35 },
  bouncy: { type: 'spring', visualDuration: 0.35, bounce: 0.55 },
} as const;

export interface MorphLabelProps {
  /** the link's real name: what it reads at rest, and what a screen reader says */
  name: string;
  /** the pool it turns into while a mouse or pen is over the link */
  signs: SignSet;
  /** the torph preset it changes with */
  morph: Morph;
  /** ms */
  duration: number;
  /** the colours a hover may take, one drawn at random each time; null is the
   *  accent colour. Empty is the accent colour too. */
  fills: (string | null)[];
  /** the gradient drifts while it shows */
  flow: boolean;
  /** one pass of the drift, ms */
  flowMs: number;
  mask: EmojiMask;
  /** a plate of the colour behind the symbols, filled in on hover */
  highlight: Highlight;
  spring: HighlightSpring;
  /** show the hover state without a pointer, to judge it */
  held?: boolean;
  /** it changes only while this media query matches */
  media?: string;
  /** it widens to the line it shows, so what follows it in a row moves along
   *  to make room; otherwise it keeps the name's width and the line runs over.
   *  Only for words (Copy): symbols come one per letter of the name, near
   *  enough its width, so the row stays still for them */
  grow?: boolean;
  /** the chance, 0 to 1, that a hover shows 3 to 5 emoji from any pack in
   *  place of the signs */
  surprise?: number;
  /** on touch, a press rolls the signs (never the emoji: there's no room) and
   *  they stay a moment after the finger lifts */
  tap?: boolean;
  /** the packs a surprise draws from; any emoji pack if not given */
  surprisePacks?: SignSet[];
  /** how long the widening takes, ms; the morph's duration if not given */
  growMs?: number;
  /** its easing, any CSS timing function */
  growEase?: string;
}

const EMOJI = /\p{Emoji_Presentation}/u;

/* how long tapped signs stay after the finger lifts, ms */
const TAP_HOLD_MS = 900;

/* how the emoji of a surprise arrive and leave, whatever the links use */
const SURPRISE_MORPH = MORPHS.find((m) => m.name === 'Smoke') ?? MORPHS[0];

/** offsetLeft up to `root`; transforms in flight do not count */
function leftIn(node: HTMLElement, root: HTMLElement) {
  let x = 0;
  for (let n: HTMLElement | null = node; n && n !== root; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft;
  }
  return x;
}

/** torph moves each letter on its own, so one gradient on the word cannot reach
 *  them: every letter gets the whole gradient, shifted by where it sits. */
function paint(root: HTMLElement) {
  const letters = [...root.querySelectorAll<HTMLElement>('span')].filter(
    // the innermost spans with words in them; torph keeps measuring elements inside some
    (s) =>
      !s.querySelector('span') &&
      s.textContent &&
      // torph's copy for screen readers, and the emoji laid back on top
      !s.closest('[torph-sr], [data-kept]'),
  );
  const lefts = letters.map((s) => leftIn(s, root));
  const width = Math.max(1, ...letters.map((s, i) => lefts[i] + s.offsetWidth));
  letters.forEach((s, i) => {
    s.dataset.paint = '';
    s.style.setProperty('--x', `${-lefts[i]}px`);
    s.style.setProperty('--span', `${width}px`);
  });
}

/** A social link's label that morphs into random symbols while its link is
 *  hovered, new ones every time: exactly one for each character of the name,
 *  punctuation included, so Are.na gets six. It listens on the
 *  link it sits in, so the whole hit area counts. Touch and keyboard leave it
 *  alone: a tap has no leave, and keyboard moves are not animated. The name
 *  holds the width, so neighbours never move under the pointer. */
export function MorphLabel({
  name,
  signs,
  morph,
  duration,
  fills,
  flow,
  flowMs,
  mask,
  highlight,
  spring,
  held,
  media,
  grow = false,
  surprise = 0,
  surprisePacks,
  tap = false,
  growMs,
  growEase,
}: MorphLabelProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const sizer = useRef<HTMLSpanElement>(null);
  const measure = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLSpanElement>(null);
  const [drawn, setDrawn] = useState<string | null>(null);
  // the colour of the latest hover, kept after it so the plate leaves in it
  const [picked, setPicked] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const count = Array.from(name).length;
  // this hover drew emoji in place of the signs: they keep their own colours
  const [surprised, setSurprised] = useState(false);
  // what the next hover does: roll the chance, bring the surprise back once,
  // or rest (plain signs) after that, so emoji never show more than twice running
  const turnNext = useRef<'chance' | 'encore' | 'rest'>('chance');
  // a surprise comes and goes in smoke
  const how = surprised ? SURPRISE_MORPH : morph;
  const hovered = drawn ?? (held ? drawFixed(signs, count, count) : null);
  const tintable = signs.tintable && !surprised;
  const fill = drawn === null && held ? (fills[count % Math.max(1, fills.length)] ?? null) : picked;
  // emoji have colours of their own: they take the gradient only through a mask
  const painted = fill !== null && hovered !== null && (tintable || mask === 'fill');
  const foiled = fill !== null && !tintable && mask === 'foil' ? hovered : null;
  // words that take the colour with an emoji among them (Copy's heart): the
  // colour would fill the emoji's shape, so its own colours go back on top
  const kept = painted && tintable && hovered && EMOJI.test(hovered) ? hovered : null;

  useEffect(() => {
    const link = ref.current?.closest('a');
    if (!link) return;
    const enter = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (media && !window.matchMedia(media).matches) return;
      const turn = turnNext.current;
      const lucky = turn === 'encore' || (turn === 'chance' && Math.random() < surprise);
      turnNext.current = turn === 'chance' && lucky ? 'encore' : turn === 'encore' ? 'rest' : 'chance';
      const next = lucky ? drawSurprise(surprisePacks) : draw(signs, count);
      setPicked(fills.length ? fills[Math.floor(Math.random() * fills.length)] : null);
      // in one render: torph takes the new preset before it changes the text,
      // so the emoji arrive in smoke
      setSurprised(lucky);
      setDrawn(next);
    };
    const leave = () => setDrawn(null);
    // a finger "leaves" as it lifts: the tap's own hold decides when to go back
    const exit = (e: PointerEvent) => {
      if (tap && e.pointerType === 'touch') return;
      leave();
    };
    link.addEventListener('pointerenter', enter);
    link.addEventListener('pointerleave', exit);

    // touch: roll on the press, so it answers the finger at once; hold the
    // signs long enough to read once it lifts, drop them if the press turns
    // into a scroll
    let held = 0;
    const press = (e: PointerEvent) => {
      if (!tap || e.pointerType !== 'touch') return;
      window.clearTimeout(held);
      setPicked(fills.length ? fills[Math.floor(Math.random() * fills.length)] : null);
      setSurprised(false);
      setDrawn(draw(signs, count));
    };
    const lift = (e: PointerEvent) => {
      if (!tap || e.pointerType !== 'touch') return;
      window.clearTimeout(held);
      held = window.setTimeout(leave, TAP_HOLD_MS);
    };
    const cancel = (e: PointerEvent) => {
      if (!tap || e.pointerType !== 'touch') return;
      window.clearTimeout(held);
      leave();
    };
    link.addEventListener('pointerdown', press);
    link.addEventListener('pointerup', lift);
    link.addEventListener('pointercancel', cancel);
    return () => {
      window.clearTimeout(held);
      link.removeEventListener('pointerenter', enter);
      link.removeEventListener('pointerleave', exit);
      link.removeEventListener('pointerdown', press);
      link.removeEventListener('pointerup', lift);
      link.removeEventListener('pointercancel', cancel);
    };
  }, [signs, count, fills, media, surprise, surprisePacks, tap]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el || !painted) return;
    const run = () => paint(el);
    run();
    const observer = new MutationObserver(run);
    observer.observe(el, { childList: true, subtree: true, characterData: true });
    const settled = window.setTimeout(run, duration + 50);
    return () => {
      observer.disconnect();
      window.clearTimeout(settled);
      el.querySelectorAll<HTMLElement>('[data-paint]').forEach((s) => delete s.dataset.paint);
    };
  }, [painted, hovered, duration, how, fill]);

  const lit = hovered !== null && highlight !== 'off';

  // from the width it has to the width it needs: set where it starts, then
  // where it goes on the next frame, so the change is a transition
  // straight on the element: px while it grows or shrinks back, the name's own
  // width (auto) otherwise
  // words and emoji have a length of their own; signs come one per letter
  const growing = grow && (signs.phrase !== undefined || surprised);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !sizer.current) return;
    if (!growing) {
      el.style.width = '';
      return;
    }
    const name = sizer.current.offsetWidth;
    const target = hovered !== null && measure.current ? Math.max(name, measure.current.offsetWidth) : name;
    const from = el.offsetWidth;
    if (Math.round(from) === Math.round(target) && hovered === null) {
      el.style.width = '';
      return;
    }
    el.style.width = `${from}px`;
    const frame = requestAnimationFrame(() => {
      el.style.width = `${target}px`;
    });
    return () => cancelAnimationFrame(frame);
  }, [growing, hovered]);

  // the icon beside the label takes the same colour, flowing with it
  useLayoutEffect(() => {
    const link = ref.current?.closest('a');
    const el = stage.current;
    if (!link || !el) return;
    link.style.setProperty('--fill', fill ?? 'linear-gradient(var(--mint-500), var(--mint-500))');
    link.style.setProperty('--flow-ms', `${flowMs}ms`);
    if (hovered !== null) link.style.setProperty('--span', `${el.offsetWidth}px`);
    link.toggleAttribute('data-morph-lit', hovered !== null);
    link.toggleAttribute('data-morph-flow', hovered !== null && flow);
  }, [fill, hovered, flow, flowMs]);

  return (
    <span
      ref={ref}
      className={styles.slot}
      data-grow={growing || undefined}
      style={
        {
          '--morph-ms': `${duration}ms`,
          '--grow-ms': `${growMs ?? duration}ms`,
          ...(growEase ? { '--grow-ease': growEase } : {}),
        } as CSSProperties
      }
      // back at the name's width: let it follow the name again
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && hovered === null) e.currentTarget.style.width = '';
      }}
    >
      <span ref={sizer} className={styles.sizer}>
        {name}
      </span>
      {growing && hovered !== null && (
        <span ref={measure} className={styles.measure} aria-hidden>
          {hovered}
        </span>
      )}
      <span
        ref={stage}
        className={styles.stage}
        data-flow={(hovered !== null && flow) || undefined}
        // always set, so the plate keeps its colour while it leaves
        style={
          {
            '--fill': fill ?? 'linear-gradient(var(--mint-500), var(--mint-500))',
            '--flow-ms': `${flowMs}ms`,
            '--morph-ms': `${duration}ms`,
          } as CSSProperties
        }
        aria-hidden
      >
        <motion.span
          className={styles.plate}
          style={ORIGIN[highlight]}
          initial={false}
          animate={lit ? { opacity: 0.22, scaleX: 1, scaleY: 1 } : { opacity: 0, ...AWAY[highlight] }}
          // with reduced motion it only fades
          transition={{
            ...(reduce ? { duration: 0 } : SPRINGS[spring]),
            opacity: { duration: 0.18, ease: EASE_OUT_QUINT },
          }}
        />
        <TextMorph
          // a new preset from the settings starts a new instance; a surprise
          // only reconfigures this one, so its change still animates
          key={morph.name}
          as="span"
          duration={duration}
          plugins={how.plugins}
          {...(how.spring ? { ease: how.spring(duration) } : {})}
        >
          {hovered ?? name}
        </TextMorph>
        {kept !== null && (
          <span key={kept} className={styles.kept} data-kept>
            {Array.from(new Intl.Segmenter().segment(kept), ({ segment }, i) =>
              EMOJI.test(segment) ? (
                <span key={i}>{segment}</span>
              ) : (
                <span key={i} className={styles.keptGap}>
                  {segment}
                </span>
              ),
            )}
          </span>
        )}
        {foiled !== null && (
          // a second copy of the emoji, as colour in their shape, over the first
          <span key={foiled} className={styles.foil}>
            <span ref={(el) => el?.style.setProperty('--span', `${el.offsetWidth}px`)}>
              {foiled}
            </span>
          </span>
        )}
      </span>
    </span>
  );
}
