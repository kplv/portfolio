'use client';

import { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { IntroText } from '@/components/intro-text';
import { InfoTable } from '@/components/project/info-table';
import { NextProjects } from '@/components/project/next-projects';
import { TeamList } from '@/components/project/team-list';
import { SectionBlockView } from '@/components/project/section-block';
import { ROUTE_SECTION_REDUCED_MOTION_TARGET } from '@/config/page-motion';
import { getAccentSolid, type Project } from '@/data/projects';
import { useOrderedRouteSectionVariants } from '@/hooks/use-ordered-route-section-variants';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import styles from './project-detail.module.css';
import { useSectionEntrance } from '@/hooks/use-section-entrance';

export interface ProjectDetailProps {
  project: Project;
  /** Called when Escape is pressed (e.g. navigate home). */
  onDismiss?: () => void;
}

export interface ProjectDetailViewProps extends ProjectDetailProps {
  /** When set, skips theme lookup from `project.accent`. */
  resolvedAccent?: string;
}

export function ProjectDetailView({
  project,
  onDismiss,
  resolvedAccent: resolvedAccentProp,
}: ProjectDetailViewProps) {
  const shouldReduceMotion = useReducedMotion();
  const entrance = useSectionEntrance();
  const sectionVariants = useOrderedRouteSectionVariants();
  const resolvedFromData = useResolvedProjectAccent(project);
  const resolvedAccent = resolvedAccentProp ?? resolvedFromData;
  const accentSolid = getAccentSolid(resolvedAccent);
  const sectionCount = project.sections?.length ?? 0;
  const reducedState = ROUTE_SECTION_REDUCED_MOTION_TARGET;

  useEffect(() => {
    if (!onDismiss) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onDismiss]);

  return (
    <article className={styles.root}>
      <div className={styles.panelContent}>
        <motion.div
          className={styles.entryBlock}
          variants={sectionVariants}
          custom={{ enterOrder: 0, exitOrder: sectionCount }}
          {...entrance(0)}
          animate={shouldReduceMotion ? reducedState : 'show'}
          exit={shouldReduceMotion ? reducedState : 'exit'}
        >
          <IntroText
            header={project.name}
            text={project.intro ?? project.description}
            accent={resolvedAccent}
          />
          {project.role && project.year && project.contribution && (
            <InfoTable
              role={project.role}
              year={project.year}
              contribution={project.contribution}
              accent={resolvedAccent}
              roleLabel={project.infoRoleLabel}
              yearLabel={project.infoYearLabel}
              contributionLabel={project.infoContributionLabel}
            />
          )}
          {project.team && (
            <TeamList members={project.team} color={accentSolid} />
          )}
        </motion.div>

        {project.sections?.map((section, i) => (
          <motion.div
            key={`section-${i}`}
            className={styles.section}
            variants={sectionVariants}
            custom={{ enterOrder: i + 1, exitOrder: sectionCount - i - 1 }}
            {...entrance(Math.min(i + 1, 4))}
            animate={shouldReduceMotion ? reducedState : 'show'}
            exit={shouldReduceMotion ? reducedState : 'exit'}
          >
            {section.blocks.map((block, j) => (
              <SectionBlockView
                key={`${j}-${block.type}`}
                block={block}
                accent={resolvedAccent}
              />
            ))}
          </motion.div>
        ))}

        <motion.div
          className={styles.section}
          variants={sectionVariants}
          custom={{ enterOrder: sectionCount + 1, exitOrder: 0 }}
          {...entrance(4)}
          animate={shouldReduceMotion ? reducedState : 'show'}
          exit={shouldReduceMotion ? reducedState : 'exit'}
        >
          <NextProjects project={project} />
        </motion.div>
      </div>
    </article>
  );
}
