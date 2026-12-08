'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { foilCardSlots } from '@/components/foil-card';
import { ProjectCarousel } from '@/components/project-carousel';
import { ProjectCaption } from '@/components/project-stack';
import { getRelatedProjects, type Project } from '@/data/projects';
import styles from './next-projects.module.css';

export interface NextProjectsProps {
  /** The project whose page this ends. Its own card is never shown. */
  project: Project;
  /** Defaults to opening `/${slug}`. */
  onProjectClick?: (project: Project) => void;
}

/** The end of a case: the other projects, as the same floating cards the home
 *  page shows (the foil face, the Bleed shadow, the drift, the press), with the
 *  home page's line under them: the name in its colour and what it was. It is
 *  the home carousel itself, given the projects that are not this one. Two cards on a ring of three places, so one is in front and
 *  one stands beside it, and the ring stops at the ends. */
export function NextProjects({ project, onProjectClick }: NextProjectsProps) {
  const router = useRouter();
  const related = useMemo(() => getRelatedProjects(project, 2), [project]);
  if (related.length === 0) return null;

  return (
    <section className={styles.root} aria-label="More projects">
      <ProjectCarousel
        className={styles.ring}
        projects={related}
        slots={3}
        {...foilCardSlots}
        renderTitle={(list, i) => (
          <ProjectCaption projects={list} activeIndex={i} className={styles.caption} />
        )}
        onProjectClick={onProjectClick ?? ((p) => router.push(`/${p.slug}`))}
      />
    </section>
  );
}
