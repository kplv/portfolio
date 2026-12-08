'use client';

import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { SPRING_ROUTE_CONTENT } from '@/config/animations';
import type { Project } from '@/data/projects';
import { ImageCard, type CardLook } from './image-card';
import { ProjectCaption } from './project-caption';
import { StackCard } from './stack-card';
import styles from './project-stack.module.css';

/** Each card's own lean and nudge (sideways in a pile that goes down, up and
 *  down in one that goes across), by place in the pile: fixed, so the pile
 *  looks dropped by hand but is the same on every visit. */
const ANGLES = [-5, 4, -2.5, 6, -4];
const NUDGES = [0, 5, -3, 4, -2];

export interface ProjectPileProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  projects: Project[];
  /** `across`: square cards overlapping left to right, the card in focus rising.
   *  `down`: 9:16 cards one below the other, the card in focus sliding out
   *  toward its line. */
  direction?: 'across' | 'down';
  /** `image`: a random image from the project, a new one every `period`
   *  while nobody is using the pile. `foil`: the home card's foil face. */
  face?: 'image' | 'foil';
  /** ms between a card's images. */
  period?: number;
  /** Image faces: how far in each image is zoomed (see ImageCard). */
  zoom?: [number, number];
  /** Image faces: the edition over the image; the home ring's plate unset. */
  look?: CardLook;
  /** Across: the whole pile's width in px; the cards are sized to fit it. */
  width?: number;
  /** The card whose line shows before anyone points at one. */
  defaultIndex?: number;
  /** Down: card height in px. Unset, it is 2.2 lines of the text beside it. */
  cardHeight?: number;
  /** How far each card sits from the one before, as a share of a card's
   *  width (across) or height (down). */
  step?: number;
  /** Scales every card's lean: 0 is straight, 1 as designed. */
  tilt?: number;
  /** Down: how far the card in focus slides toward its line, as a share of a
   *  card's width. Enough that a card low in the pile shows from under the others. */
  slide?: number;
  /** Across: how far the card in focus rises, px. */
  lift?: number;
  /** Across: how much bigger the card in focus gets, as it floats up (the
   *  about page's avatar and CV tiles do 1.1). */
  float?: number;
  /** Across: how much of its lean the card in focus loses, 0..1 (the CV
   *  tile goes from -7 to -2 degrees, about 0.7). */
  straighten?: number;
  onProjectClick?: (project: Project) => void;
}

/** The home projects as a small pile of cards, each leaning its own way, the
 *  first on top, with one line that names the card in focus (the first,
 *  until someone points at another). Across, the line is above the cards and
 *  as wide as the column (the intro's width), the cards overlap left to right
 *  and the one in focus rises; down, the line is beside the cards, which sit
 *  one below the other, and the one in focus slides out toward it. On a touch screen the first
 *  tap picks a card and the second opens it. */
export function ProjectPile({
  projects,
  direction = 'across',
  face = 'image',
  period = 5000,
  zoom,
  look,
  width = 420,
  defaultIndex = 0,
  cardHeight,
  step = direction === 'across' ? 0.5 : 0.32,
  tilt = 1,
  slide = 0.45,
  lift = 14,
  float = 1.1,
  straighten = 0.7,
  onProjectClick,
  className,
  style,
  ...motionProps
}: ProjectPileProps) {
  const [active, setActive] = useState(() => Math.min(Math.max(defaultIndex, 0), projects.length - 1));
  const pointerType = useRef<string>('mouse');
  /* someone is pointing at, touching or tabbing through the pile: the
     images hold still until they leave */
  const [pointerIn, setPointerIn] = useState(false);
  const [focusIn, setFocusIn] = useState(false);
  const inUse = pointerIn || focusIn;
  const reduce = useReducedMotion();
  const n = projects.length;
  const across = direction === 'across';
  /* the card's width, for the image sizes (across: the pile's width shared out) */
  const cardPx = direction === 'across' ? Math.ceil(width / (1 + step * (n - 1))) : (cardHeight ?? 84) * 0.6;

  const open = (i: number) => {
    if (pointerType.current === 'touch' && i !== active) {
      setActive(i);
      return;
    }
    onProjectClick?.(projects[i]);
  };

  return (
    <motion.div
      {...motionProps}
      className={[styles.pileRoot, className].filter(Boolean).join(' ')}
      data-direction={direction}
      onPointerEnter={() => setPointerIn(true)}
      onPointerLeave={() => setPointerIn(false)}
      onFocus={() => setFocusIn(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusIn(false);
      }}
      style={{
        ...style,
        ...(direction === 'down' && cardHeight ? { ['--card-h' as string]: `${cardHeight}px` } : null),
        ['--pile-w' as string]: `${width}px`,
        ['--step' as string]: step,
        ['--slide' as string]: slide,
        ['--lift' as string]: `${lift}px`,
        ['--n' as string]: n,
      }}
    >
      <div className={styles.pile} role="group" aria-label="Projects">
        {projects.map((p, i) => {
          const angle = ANGLES[i % ANGLES.length] * tilt;
          const on = i === active;
          const card: ReactNode =
            face === 'image' ? (
              <span className={styles.card}>
                <span className={styles.cardFace}>
                  <ImageCard
                    project={p}
                    zoom={zoom}
                    look={look}
                    paused={inUse}
                    period={period}
                    /* each card changes a third of a period after the one before */
                    delay={(i * period) / Math.max(n, 1)}
                    width={cardPx}
                  />
                </span>
              </span>
            ) : (
              <StackCard project={p} shadow={false} />
            );
          return (
            <button
              key={p.id}
              type="button"
              className={styles.pileSlot}
              data-active={on}
              aria-label={p.homeCaption ? `${p.name}, ${p.homeCaption}` : p.name}
              style={
                {
                  '--i': i,
                  '--angle': `${angle}deg`,
                  '--nudge': `${NUDGES[i % NUDGES.length] * tilt}px`,
                  /* across, the card in focus comes to the front and the rest
                     stack by how far they are from it, so each one keeps a
                     piece showing to point at; down, the first is on top */
                  zIndex: across ? n - Math.abs(i - active) : n - i,
                } as CSSProperties
              }
              onPointerDown={(e) => {
                pointerType.current = e.pointerType;
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' || e.pointerType === 'pen') setActive(i);
              }}
              onFocus={(e) => {
                /* keyboard only: a tap focuses too, and would select the card
                   before the click could tell a first tap from a second */
                if (e.currentTarget.matches(':focus-visible')) setActive(i);
              }}
              onClick={() => open(i)}
            >
              {across ? (
                /* the card in focus floats up, bigger and nearly straight, on
                   the about page's spring; the slot (the hit area) stays put */
                <motion.span
                  className={styles.pileFloat}
                  initial={false}
                  animate={
                    on
                      ? { y: -lift, scale: float, rotate: -angle * straighten }
                      : { y: 0, scale: 1, rotate: 0 }
                  }
                  transition={reduce ? { duration: 0 } : SPRING_ROUTE_CONTENT}
                >
                  {card}
                </motion.span>
              ) : (
                card
              )}
            </button>
          );
        })}
      </div>
      {/* the line opens the project it names; the cards carry the labels,
          so it is hidden from screen readers rather than read twice */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className={styles.pileLine}
        onClick={() => onProjectClick?.(projects[active])}
      >
        <ProjectCaption
          projects={projects}
          activeIndex={active}
          hug={direction === 'across' ? 'top' : 'center'}
        />
      </button>
    </motion.div>
  );
}
