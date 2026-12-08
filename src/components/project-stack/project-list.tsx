'use client';

import { motion, type HTMLMotionProps } from 'motion/react';
import type { Framing } from '@/components/foil-card';
import type { Project } from '@/data/projects';
import { ProjectLine } from './project-caption';
import { StackCard } from './stack-card';
import styles from './project-stack.module.css';

/** The phone in a 4:3 card: a little narrower than the card and starting just
 *  under its top edge, so it reads as a phone rising out of the plate. */
export const LIST_FRAMING: Framing = { phoneW: 0.62, phoneX: 0, phoneY: 0.12 };

export interface ProjectListProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  projects: Project[];
  /** Card height in px. Unset, it is two lines of the text beside it. */
  cardHeight?: number;
  /** Where the phone sits in the card. */
  framing?: Framing;
  onProjectClick?: (project: Project) => void;
}

/** The home projects, all at once: one row each, a small 4:3 card as tall as
 *  two lines of text, and the project's line beside it. Pointing at a row
 *  sets the others back a little. */
export function ProjectList({
  projects,
  cardHeight,
  framing = LIST_FRAMING,
  onProjectClick,
  className,
  style,
  ...motionProps
}: ProjectListProps) {
  return (
    <motion.div
      {...motionProps}
      className={[styles.listRoot, className].filter(Boolean).join(' ')}
      style={{
        ...style,
        ...(cardHeight ? { ['--card-h' as string]: `${cardHeight}px` } : null),
      }}
    >
      <ul className={styles.list} aria-label="Projects">
        {projects.map((p) => (
          <li key={p.id}>
            <button type="button" className={styles.row} onClick={() => onProjectClick?.(p)}>
              <span className={styles.rowCard} aria-hidden="true">
                <StackCard project={p} framing={framing} shadow={false} />
              </span>
              <ProjectLine project={p} />
            </button>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
