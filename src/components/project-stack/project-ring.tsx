'use client';

import { useCallback, useState } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { foilCardSlots } from '@/components/foil-card';
import { getPersistedFront, ProjectCarousel } from '@/components/project-carousel';
import type { Project } from '@/data/projects';
import { ProjectCaption } from './project-caption';
import styles from './project-stack.module.css';

export interface ProjectRingProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  projects: Project[];
  /** Remember the front card under this key (see ProjectCarousel). */
  persistKey?: string;
  onProjectClick?: (project: Project) => void;
}

/** Phone: the floating cards from the end of a project page (the home
 *  carousel, foil faces and all), with the project's line above them, where
 *  a thumb on the cards never covers it. The line follows the front card,
 *  live as the ring turns. */
export function ProjectRing({
  projects,
  persistKey,
  onProjectClick,
  className,
  ...motionProps
}: ProjectRingProps) {
  const [active, setActive] = useState(() =>
    persistKey ? getPersistedFront(persistKey, projects.length) : 0,
  );
  const handleActive = useCallback(
    (p: Project) => {
      const i = projects.indexOf(p);
      if (i >= 0) setActive(i);
    },
    [projects],
  );

  return (
    <motion.div {...motionProps} className={[styles.ringRoot, className].filter(Boolean).join(' ')}>
      <ProjectCaption projects={projects} activeIndex={active} hug="bottom" />
      <ProjectCarousel
        className={styles.ringCarousel}
        projects={projects}
        persistKey={persistKey}
        {...foilCardSlots}
        showTitle={false}
        onActiveChange={handleActive}
        onProjectClick={onProjectClick}
      />
    </motion.div>
  );
}
