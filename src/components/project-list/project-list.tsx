'use client';

import { motion, type HTMLMotionProps } from 'motion/react';
import { ProjectCard } from '@/components/project-card';
import type { Project } from '@/data/projects';
import styles from './project-list.module.css';

export interface ProjectListProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  projects: Project[];
  onProjectClick?: (project: Project) => void;
  /** where each card's words sit under its picture */
  align?: 'start' | 'center';
}

export function ProjectList({
  projects,
  onProjectClick,
  align,
  className,
  ...motionProps
}: ProjectListProps) {
  return (
    <motion.div
      {...motionProps}
      className={[styles.container, className].filter(Boolean).join(' ')}
    >
      {projects.map((project, i) => (
        <ProjectCard
          key={project.id}
          eager={i < 2}
          project={project}
          onProjectClick={onProjectClick}
          align={align}
          order={i}
        />
      ))}
    </motion.div>
  );
}
