'use client';

import { useMemo, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useMotionTokens } from '@/config/motion-tokens';
import {
  getAccentSolid,
  getAccentTextStyle,
  isCssGradient,
} from '@/data/projects';
import { CaptionBox } from './caption-box';
import { Counter } from './counter';
import styles from './media-label.module.css';

const arrowButtonVariants = {
  rest: {},
  pressed: {},
} as const;

export interface MediaLabelProps {
  label?: string;
  /** Resolved project accent (CSS solid, gradient, or display token). */
  accent: string;
  onPrev?: () => void;
  onNext?: () => void;
  current?: number;
  total?: number;
}

export function MediaLabel({
  label,
  accent,
  onPrev,
  onNext,
  current,
  total,
}: MediaLabelProps) {
  const shouldReduceMotion = useReducedMotion();
  const tokens = useMotionTokens();
  const arrowVariants = useMemo(
    () => ({
      rest: { x: 0, transition: tokens.arrow.spring },
      pressed: { x: tokens.arrow.offsetX, transition: tokens.arrow.spring },
    }),
    [tokens.arrow.offsetX, tokens.arrow.spring],
  );
  const accentSolid = getAccentSolid(accent);
  /** Gradient + `background-clip: text` is unreliable for small UI type; use derived solid. */
  const counterTextStyle: CSSProperties = isCssGradient(accent)
    ? { color: accentSolid }
    : getAccentTextStyle(accent);

  const showPill = onPrev != null && onNext != null;
  const showCounter = current != null && total != null;
  const showControls = showPill || showCounter;

  const tapVariant =
    shouldReduceMotion || !showPill ? undefined : ('pressed' as const);

  return (
    <div
      className={styles.container}
      style={
        {
          '--media-label-fill': accent,
          '--media-label-solid': accentSolid,
        } as CSSProperties
      }
    >
      {showControls ? (
        <div className={styles.controlContainer}>
          {showPill ? (
            <div className={styles.buttonContainer}>
              <motion.button
                type="button"
                className={[styles.arrowButton, styles.arrowButtonPrev].join(' ')}
                onClick={onPrev}
                aria-label="Previous image"
                variants={arrowButtonVariants}
                initial="rest"
                animate="rest"
                whileTap={tapVariant}
              >
                <span className={styles.arrowFlip} aria-hidden>
                  <motion.span className={styles.arrow} variants={arrowVariants} aria-hidden />
                </span>
              </motion.button>
              <motion.button
                type="button"
                className={[styles.arrowButton, styles.arrowButtonNext].join(' ')}
                onClick={onNext}
                aria-label="Next image"
                variants={arrowButtonVariants}
                initial="rest"
                animate="rest"
                whileTap={tapVariant}
              >
                <motion.span className={styles.arrow} variants={arrowVariants} aria-hidden />
              </motion.button>
            </div>
          ) : null}
          {showCounter ? (
            <div className={styles.counterContainer}>
              <span className={styles.counterIcon} aria-hidden />
              <span className={styles.srOnly}>
                Image {current} of {total}
              </span>
              <span
                className={styles.counterText}
                style={counterTextStyle}
                aria-hidden
              >
                <Counter value={current} />
                <span className={styles.counterDim}> / {total}</span>
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
      {/* the next caption replaces this one at once: it is a paragraph to read,
          and any motion in it reads as the text being rearranged */}
      {label ? (
        <CaptionBox>
          <p className={styles.label}>{label}</p>
        </CaptionBox>
      ) : null}
    </div>
  );
}
