'use client';

import { useEffect, useCallback, useLayoutEffect, useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { usePathname, useRouter } from 'next/navigation';
import { AboutSectionContent } from '@/components/about-client/about-client';
import { useSectionEntrance } from '@/hooks/use-section-entrance';
import { IntroText } from '@/components/intro-text';
import { ProjectDetail } from '@/components/project-detail';
import { ProjectList } from '@/components/project-list';
import { ArenaIcon } from '@/components/icons/arena-icon';
import { LinkedInIcon } from '@/components/icons/linkedin-icon';
import { SocialLink } from '@/components/social-link/social-link';
import { SocialLinkList } from '@/components/social-link-list/social-link-list';
import {
  ABOUT_PRESENCE_BRIDGE,
  ROUTE_SECTION_REDUCED_MOTION_TARGET,
  ROUTE_SHELL_ANIMATE_PRESENCE_PROPS,
} from '@/config/page-motion';
import { getProjectByPathname, type Project } from '@/data/projects';
import { useOrderedRouteSectionVariants } from '@/hooks/use-ordered-route-section-variants';
import styles from './home-client.module.css';

const DEFAULT_TITLE = 'Denis Kopylov — Product Designer';
const INTRO_HEADER = 'Denis Kopylov';
const INTRO_TEXT =
  'Product designer. I code, tinker animations, and enjoy squishy buttons. Derzeit bin ich bei Finanzfluss.';
const ABOUT_TITLE = 'About — Denis Kopylov';

export interface HomeClientProps {
  projects: Project[];
  /** Page-level layout class from page.module.css applied to the main element */
  className?: string;
}

const MotionIntroText = motion(IntroText);
const MotionSocialLinkList = motion(SocialLinkList);
const MotionProjectList = motion(ProjectList);

/* where the home page was scrolled to when a project was opened from it */
let homeScroll: number | null = null;

/** Puts the home page back where it was left, on its way back from a project
 *  (Go Back, Escape or the browser's back). Mounted with the home view. */
function RestoreHomeScroll() {
  useLayoutEffect(() => {
    if (homeScroll == null) return;
    const y = homeScroll;
    homeScroll = null;
    window.scrollTo(0, y);
    // again once the router has finished its own scroll handling
    const frame = requestAnimationFrame(() => window.scrollTo(0, y));
    return () => cancelAnimationFrame(frame);
  }, []);
  return null;
}

export function HomeClient({ projects, className }: HomeClientProps) {
  const shouldReduceMotion = useReducedMotion();
  const entrance = useSectionEntrance();
  const homeSectionVariants = useOrderedRouteSectionVariants();
  const pathname = usePathname();
  const isAbout = pathname === '/about';
  const isHome = pathname === '/';

  const projectFromRoute = useMemo(
    () => getProjectByPathname(pathname, projects),
    [pathname, projects],
  );
  const isProject = projectFromRoute != null;

  const showNavPadding = isHome || isAbout || isProject;

  const router = useRouter();

  /** Home shows only visible projects; hidden ones keep their routes. */
  const homeProjects = useMemo(
    () => projects.filter((p) => !p.hidden),
    [projects],
  );

  const handleOpenProject = useCallback(
    (project: Project) => {
      homeScroll = window.scrollY;
      router.push(`/${project.slug}`);
    },
    [router],
  );

  const handleCloseProject = useCallback(() => {
    router.replace('/', { scroll: false });
  }, [router]);

  useEffect(() => {
    if (projectFromRoute) {
      document.title = `${projectFromRoute.name} — Denis Kopylov`;
    } else if (isAbout) {
      document.title = ABOUT_TITLE;
    } else {
      document.title = DEFAULT_TITLE;
    }
  }, [projectFromRoute, isAbout]);

  const mainClassName = [className, showNavPadding ? styles.contentPadNav : null]
    .filter(Boolean)
    .join(' ');
  const reducedState = ROUTE_SECTION_REDUCED_MOTION_TARGET;

  return (
    <div className={styles.root}>
      <main className={mainClassName}>
        <div className={styles.content}>
          <AnimatePresence {...ROUTE_SHELL_ANIMATE_PRESENCE_PROPS}>
            {isAbout ? (
              <motion.div
                key="about"
                style={{ display: 'contents' }}
                variants={ABOUT_PRESENCE_BRIDGE}
                initial="show"
                animate="show"
                exit="exit"
              >
                <AboutSectionContent />
              </motion.div>
            ) : projectFromRoute ? (
              <motion.div
                key={`project-${projectFromRoute.slug}`}
                style={{ display: 'contents' }}
              >
                <ProjectDetail
                  project={projectFromRoute}
                  onDismiss={handleCloseProject}
                />
              </motion.div>
            ) : (
              <motion.div key="home" style={{ display: 'contents' }}>
                <RestoreHomeScroll />
                <MotionIntroText
                  variants={homeSectionVariants}
                  custom={{ enterOrder: 0, exitOrder: 2 }}
                  {...entrance(0)}
                  animate={shouldReduceMotion ? reducedState : 'show'}
                  exit={shouldReduceMotion ? reducedState : 'exit'}
                  header={INTRO_HEADER}
                  plainHeader
                  text={INTRO_TEXT}
                />

                <MotionSocialLinkList
                  variants={homeSectionVariants}
                  custom={{ enterOrder: 1, exitOrder: 1 }}
                  {...entrance(1)}
                  animate={shouldReduceMotion ? reducedState : 'show'}
                  exit={shouldReduceMotion ? reducedState : 'exit'}
                >
                  <SocialLink
                    href="https://www.linkedin.com/in/deniskplv/"
                    text="LinkedIn"
                    icon={<LinkedInIcon />}
                  />
                  <SocialLink
                    href="https://www.are.na/denis-kopylov/channels"
                    text="Are.na"
                    icon={<ArenaIcon />}
                  />
                  <SocialLink href="/about" text="About" />
                </MotionSocialLinkList>

                <MotionProjectList
                  variants={homeSectionVariants}
                  custom={{ enterOrder: 2, exitOrder: 0 }}
                  // its cards come in one after another on their own (`--card-order`)
                  initial={false}
                  animate={shouldReduceMotion ? reducedState : 'show'}
                  exit={shouldReduceMotion ? reducedState : 'exit'}
                  projects={homeProjects}
                  align="center"
                  onProjectClick={handleOpenProject}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
