'use client';

import { useMemo } from 'react';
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
  if (related.length === 0) return null;

  return (
    <section className={styles.root} aria-label="More projects">
      <ProjectList
        className={styles.list}
        projects={related}
        align="center"
        onProjectClick={onProjectClick ?? ((p) => router.push(`/${p.slug}`))}
      />
    </section>
  );
}
