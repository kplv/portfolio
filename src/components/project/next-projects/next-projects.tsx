'use client';

import { useMemo, useRef } from 'react';
import { useInView } from 'motion/react';
import { useRouter } from 'next/navigation';
import { ProjectList } from '@/components/project-list';
import { getRelatedProjects, type Project } from '@/data/projects';
import styles from './next-projects.module.css';

export interface NextProjectsProps {
  /** The project whose page this ends. Its own card is never shown. */
  project: Project;
  /** Defaults to opening `/${slug}`. */
  onProjectClick?: (project: Project) => void;
}

/** The end of a case: the other projects, as the home page's cards, one per
 *  row across the column, with their words centred under the pictures, as on the home page. */
export function NextProjects({ project, onProjectClick }: NextProjectsProps) {
  const router = useRouter();
  const related = useMemo(() => getRelatedProjects(project, 2), [project]);
  const ref = useRef<HTMLElement>(null);
  // both cards come in together, one after the other, once the section's top
  // is a tenth of the screen up from the bottom: early enough not to be
  // scrolled past, late enough not to play unseen
  const shown = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  if (related.length === 0) return null;

  return (
    <section
      ref={ref}
      className={styles.root}
      aria-label="More projects"
      data-cards-shown={shown || undefined}
    >
      <ProjectList
        className={styles.list}
        projects={related}
        align="center"
        arrive="scroll"
        onProjectClick={onProjectClick ?? ((p) => router.push(`/${p.slug}`))}
      />
    </section>
  );
}
