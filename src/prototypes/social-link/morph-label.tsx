'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { TextMorph } from 'torph/react';
import { EASE_OUT_QUINT, SPRING_THUMBNAIL_HOVER } from '@/config/animations';
import type { Morph } from './morphs';
import { draw, drawFixed, type SignSet } from './signs';
import styles from './social-link-proto.module.css';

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
}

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
    (s) => !s.querySelector('span') && s.textContent && !s.closest('[torph-sr]'),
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
}: MorphLabelProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLSpanElement>(null);
  const [drawn, setDrawn] = useState<string | null>(null);
  // the colour of the latest hover, kept after it so the plate leaves in it
  const [picked, setPicked] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const count = Array.from(name).length;
  const hovered = drawn ?? (held ? drawFixed(signs, count, count) : null);
  const fill = drawn === null && held ? (fills[count % Math.max(1, fills.length)] ?? null) : picked;
  // emoji have colours of their own: they take the gradient only through a mask
  const painted = fill !== null && hovered !== null && (signs.tintable || mask === 'fill');
  const foiled = fill !== null && !signs.tintable && mask === 'foil' ? hovered : null;

  useEffect(() => {
    const link = ref.current?.closest('a');
    if (!link) return;
    const enter = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      setDrawn(draw(signs, count));
      setPicked(fills.length ? fills[Math.floor(Math.random() * fills.length)] : null);
    };
    const leave = () => setDrawn(null);
    link.addEventListener('pointerenter', enter);
    link.addEventListener('pointerleave', leave);
    return () => {
      link.removeEventListener('pointerenter', enter);
      link.removeEventListener('pointerleave', leave);
    };
  }, [signs, count, fills]);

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
  }, [painted, hovered, duration, morph, fill]);

  const lit = hovered !== null && highlight !== 'off';

  return (
    <span ref={ref} className={styles.slot}>
      <span className={styles.sizer}>{name}</span>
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
          // a new preset starts a new instance
          key={morph.name}
          as="span"
          duration={duration}
          plugins={morph.plugins}
          {...(morph.spring ? { ease: morph.spring(duration) } : {})}
        >
          {hovered ?? name}
        </TextMorph>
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
