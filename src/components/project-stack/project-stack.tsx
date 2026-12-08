'use client';

import { useRef, useState, type CSSProperties } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import type { Project } from '@/data/projects';
import { ProjectCaption } from './project-caption';
import { StackCard } from './stack-card';
import styles from './project-stack.module.css';

export interface ProjectStackProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  projects: Project[];
  /** The card that is lifted and captioned before anyone points at one. */
  defaultIndex?: number;
  /** Card width in px. Unset, the CSS fits it to the screen height. */
  cardWidth?: number;
  /** How far each card steps right, as a share of a card's width. */
  step?: number;
  /** The whole stack's tilt, degrees. */
  tilt?: number;
  /** Degrees between the first and last card's angle. */
  fan?: number;
  /** How far the active card rises, px. */
  lift?: number;
  onProjectClick?: (project: Project) => void;
}

/** The home projects: one line that names the card in focus, and under it
 *  the cards overlapped in a fan, the first on top. The line is above so a
 *  finger or pointer on the cards never covers it. Pointing at a card (or
 *  focusing it) lifts it and swaps the line; leaving keeps the last one, so
 *  nothing flickers on the way out. On a touch screen the first tap on a
 *  card lifts it and the second opens it. */
export function ProjectStack({
  projects,
  defaultIndex = 0,
  cardWidth,
  step = 0.55,
  tilt = -2,
  fan = 4,
  lift = 12,
  onProjectClick,
  className,
  style,
  ...motionProps
}: ProjectStackProps) {
  const [active, setActive] = useState(() =>
    Math.min(Math.max(defaultIndex, 0), projects.length - 1),
  );
  const pointerType = useRef<string>('mouse');
  const n = projects.length;

  const angleOf = (i: number) =>
    n > 1 ? tilt - fan / 2 + (fan * i) / (n - 1) : tilt;

  return (
    <motion.div
      {...motionProps}
      className={[styles.root, className].filter(Boolean).join(' ')}
      style={{
        ...style,
        ...(cardWidth ? { ['--card-w' as string]: `${cardWidth}px` } : null),
        ['--step' as string]: step,
        ['--lift' as string]: `${lift}px`,
        ['--n' as string]: n,
        ['--first-angle' as string]: `${angleOf(0)}deg`,
      }}
    >
      <ProjectCaption projects={projects} activeIndex={active} hug="bottom" />
      <div className={styles.stack} role="group" aria-label="Projects">
        {projects.map((p, i) => (
          <button
            key={p.id}
            type="button"
            className={styles.slot}
            data-active={i === active}
            aria-label={p.homeCaption ? `${p.name}, ${p.homeCaption}` : p.name}
            style={
              {
                '--i': i,
                '--angle': `${angleOf(i)}deg`,
                zIndex: n - i,
              } as CSSProperties
            }
            onPointerDown={(e) => {
              pointerType.current = e.pointerType;
            }}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse' || e.pointerType === 'pen') setActive(i);
            }}
            onFocus={(e) => {
              /* keyboard only: a tap focuses too, and that would lift the
                 card before the click could tell a first tap from a second */
              if (e.currentTarget.matches(':focus-visible')) setActive(i);
            }}
            onClick={() => {
              if (pointerType.current === 'touch' && i !== active) {
                setActive(i);
                return;
              }
              onProjectClick?.(p);
            }}
          >
            <StackCard project={p} />
          </button>
        ))}
      </div>
    </motion.div>
  );
}
