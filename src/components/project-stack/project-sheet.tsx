'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { Drawer } from 'vaul';
import { useMotionTokens } from '@/config/motion-tokens';
import type { Project } from '@/data/projects';
import { ProjectCaption } from './project-caption';
import { StackCard } from './stack-card';
import styles from './project-stack.module.css';

/** The same cards in a sideways snap gallery, the first one left-aligned and
 *  the next peeking in. The line above them follows the card in view; it is
 *  above so the thumb on the cards never covers it. */
export function ProjectGallery({
  projects,
  onSelect,
}: {
  projects: Project[];
  onSelect?: (project: Project) => void;
}) {
  const [active, setActive] = useState(0);

  const onScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const cards = Array.from(el.children) as HTMLElement[];
    if (!cards.length) return;
    /* at the end the last cards can't reach the left edge, so the end wins */
    if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 2) {
      setActive(cards.length - 1);
      return;
    }
    const start = cards[0].offsetLeft;
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - start - el.scrollLeft);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    setActive(best);
  }, []);

  return (
    <div className={styles.galleryRoot}>
      <ProjectCaption
        projects={projects}
        activeIndex={active}
        hug="bottom"
        className={styles.galleryCaption}
      />
      {/* data-vaul-no-drag: a sideways swipe here scrolls the cards and
          never starts dragging the sheet */}
      <div className={styles.gallery} onScroll={onScroll} data-vaul-no-drag="">
        {projects.map((p) => (
          <button
            key={p.id}
            type="button"
            className={styles.galleryCard}
            aria-label={p.homeCaption ? `${p.name}, ${p.homeCaption}` : p.name}
            onClick={() => onSelect?.(p)}
          >
            <StackCard project={p} />
          </button>
        ))}
      </div>
    </div>
  );
}

export interface ProjectSheetProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  projects: Project[];
  /** The small heading above the button. */
  heading?: string;
  /** Opens the sheet on mount (for the plush jungle). */
  defaultOpen?: boolean;
  onProjectClick?: (project: Project) => void;
}

/** Vaul's close is 0.5s on a strong ease-out: by here the sheet is nearly
 *  down, and the project can start coming in. */
const OPEN_AFTER_CLOSE_MS = 320;

/** Phone: a "Projects" button; it opens a sheet (Vaul) with the gallery.
 *  Picking a card closes the sheet first and opens the project as it
 *  lands, so the page never changes under a half-open sheet. (Vaul's
 *  onAnimationEnd only fires when Vaul closes itself, not when `open` is
 *  set from here, hence the timer.) */
export function ProjectSheet({
  projects,
  heading = 'Mostly mobile, from 2020–26',
  defaultOpen = false,
  onProjectClick,
  className,
  ...motionProps
}: ProjectSheetProps) {
  const [open, setOpen] = useState(defaultOpen);
  const shouldReduceMotion = useReducedMotion();
  const tokens = useMotionTokens();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <motion.div {...motionProps} className={[styles.sheetRoot, className].filter(Boolean).join(' ')}>
      <div className={styles.sheetPrompt}>
        {heading ? <h2 className={styles.sheetHeading}>{heading}</h2> : null}
        {/* the Go Back button's look: the glass plate, the ghost border, the press */}
        <motion.button
          type="button"
          className={styles.projectsButton}
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          whileTap={
            shouldReduceMotion
              ? undefined
              : { scale: tokens.interactiveTap.scale, transition: tokens.interactiveTap.spring }
          }
        >
          Projects
        </motion.button>
      </div>
      <Drawer.Root open={open} onOpenChange={setOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className={styles.overlay} />
          <Drawer.Content className={styles.sheet} aria-describedby={undefined}>
            <span className={styles.handle} aria-hidden="true" />
            <Drawer.Title className={styles.srOnly}>Projects</Drawer.Title>
            <ProjectGallery
              projects={projects}
              onSelect={(p) => {
                setOpen(false);
                if (timer.current) clearTimeout(timer.current);
                timer.current = setTimeout(() => onProjectClick?.(p), OPEN_AFTER_CLOSE_MS);
              }}
            />
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </motion.div>
  );
}
