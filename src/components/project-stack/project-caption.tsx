'use client';

import { getAccentTextStyle, type Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import styles from './project-stack.module.css';

function CaptionLine({ project, active }: { project: Project; active: boolean }) {
  const accent = useResolvedProjectAccent(project);
  return (
    <span className={styles.captionLine} data-active={active} aria-hidden={!active}>
      <span className={styles.captionName} style={getAccentTextStyle(accent)}>
        {project.name}
      </span>
      {project.homeCaption ? `, ${project.homeCaption}` : null}
    </span>
  );
}

/** One project's line, standing on its own: the name in its colour, then
 *  what it was. */
export function ProjectLine({ project, className }: { project: Project; className?: string }) {
  const accent = useResolvedProjectAccent(project);
  return (
    <span className={[styles.lineText, className].filter(Boolean).join(' ')}>
      <span className={styles.captionName} style={getAccentTextStyle(accent)}>
        {project.name}
      </span>
      {project.homeCaption ? `, ${project.homeCaption}` : null}
    </span>
  );
}

/** One line per project, all stacked in the same grid cell: the box is as
 *  tall as the longest line, so swapping never moves anything around it.
 *  The lines crossfade through a small blur, so two never read at once.
 *  Spans only, so it can sit inside a button. */
export function ProjectCaption({
  projects,
  activeIndex,
  hug = 'top',
  className,
}: {
  projects: Project[];
  activeIndex: number;
  /** Where a shorter line sits: `bottom` when the cards are under the line,
   *  `center` when they are beside it. */
  hug?: 'top' | 'center' | 'bottom';
  className?: string;
}) {
  return (
    <span className={[styles.caption, className].filter(Boolean).join(' ')} data-hug={hug}>
      {projects.map((p, i) => (
        <CaptionLine key={p.id} project={p} active={i === activeIndex} />
      ))}
    </span>
  );
}
