'use client';

import { useState, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import Image, { getImageProps } from 'next/image';
import type { Transition } from 'motion/react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  EASE_OUT_QUINT,
  SPRING_THUMBNAIL_HOVER,
  SPRING_THUMBNAIL_PRESS,
} from '@/config/animations';
import { ImageSkeleton, LoadingContext, useReveal } from '@/components/image-skeleton';
import { useMotionTokens } from '@/config/motion-tokens';
import { getAccentSolid, getAccentTextStyle, type Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { PROJECT_PICTURE_SIZES } from '@/components/project/media-block';
import { YearTag } from '@/components/year-tag';
import styles from './project-card.module.css';

/** Temporarily hidden; flip to true to bring the year tag back. */
const SHOW_YEAR_TAG = false;

export interface ProjectCardThumbnailTuning {
  restScale: number;
  hoverScale: number;
  pressScale: number;
  hover: Transition;
  press: Transition;
}

export interface ProjectCardProps {
  project: Project;
  onProjectClick?: (project: Project) => void;
  tuning?: ProjectCardThumbnailTuning;
  /** fetch the picture at once: for the cards on screen when the page opens */
  eager?: boolean;
  /** where the words sit under the picture */
  align?: 'start' | 'center';
  /** its place in the list: the cards come in one after another */
  order?: number;
  /** when it comes in: as the page loads, or once a list around it says
   *  `data-cards-shown` (the cards at the end of a project, as they are
   *  scrolled to) */
  arrive?: 'load' | 'scroll';
}

/** the same resized file the project page will ask for */
function prefetchImage(src: string) {
  const { props } = getImageProps({ src, alt: '', fill: true, sizes: PROJECT_PICTURE_SIZES, quality: 90 });
  const img = new window.Image();
  img.sizes = props.sizes ?? '';
  img.srcset = props.srcSet ?? '';
  img.src = props.src;
}

function prefetchProjectMedia(project: Project) {
  project.sections?.forEach((section) => {
    section.blocks.forEach((block) => {
      if (block.type !== 'media') return;
      const medias = Array.isArray(block.media)
        ? block.media
        : [block.media];
      for (const m of medias) {
        if (m.type === 'image') prefetchImage(m.src);
        if (m.type === 'video' && m.poster) {
          const img = new window.Image();
          img.src = m.poster;
        }
      }
    });
  });
}

const fadeTransition = {
  duration: 0.2,
  ease: [0.23, 1, 0.32, 1] as [number, number, number, number],
};

/** The phone on a card. It comes up a little on a spring once it has loaded. */
function CardPhone({
  src,
  alt,
  reveal,
  eager,
}: {
  src: string;
  alt: string;
  reveal: ReturnType<typeof useReveal>;
  eager?: boolean;
}) {
  const { shown, ref, onLoad } = reveal;
  const { card, arrive } = useContext(LoadingContext);
  const reduce = useReducedMotion();
  // one shape for everyone: the server cannot know about reduced motion. One
  // transform string, not y and scale: motion runs that on the compositor, so a
  // busy main thread cannot make it stutter
  const away = { opacity: 0, transform: `translateY(${arrive.rise}px) scale(${arrive.from})` };
  return (
    <>
      {(card === 'outline' || card === 'both') && <ImageSkeleton src={src} shown={shown} look="shimmer" />}
      <motion.div
        className={styles.arrive}
        initial={false}
        animate={shown ? { opacity: 1, transform: 'translateY(0px) scale(1)' } : away}
        transition={
          !shown
            ? { duration: 0 }
            : reduce
              ? // it only fades: the rise is undone at once, while still unseen
                { duration: 0, opacity: { duration: 0.2 } }
              : {
                  type: 'spring',
                  visualDuration: arrive.ms / 1000,
                  bounce: arrive.bounce,
                  opacity: { duration: 0.2, ease: 'easeOut' },
                }
        }
      >
        <Image
          ref={ref}
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 428px) 70vw, 364px"
          quality={90}
          // the first cards are the first thing to see: do not leave them for later
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
          className={styles.image}
          onLoad={onLoad}
          // a picture that will not come must not leave its card waiting
          onError={onLoad}
        />
      </motion.div>
    </>
  );
}

function useCanHover() {
  const [canHover, setCanHover] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    setCanHover(mq.matches);
    const handler = () => setCanHover(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return canHover;
}

export function ProjectCard({
  project,
  onProjectClick,
  tuning,
  eager,
  align = 'start',
  order = 0,
  arrive = 'load',
}: ProjectCardProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const canHover = useCanHover();
  const prefetchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { cardHover, cardThumbnail } = useMotionTokens();

  const t = useMemo<ProjectCardThumbnailTuning>(
    () =>
      tuning ?? {
        restScale: cardThumbnail.restScale,
        hoverScale: cardThumbnail.hoverScale,
        pressScale: cardThumbnail.pressScale,
        hover: SPRING_THUMBNAIL_HOVER,
        press: SPRING_THUMBNAIL_PRESS,
      },
    [
      tuning,
      cardThumbnail.restScale,
      cardThumbnail.hoverScale,
      cardThumbnail.pressScale,
    ],
  );

  const resolvedAccent = useResolvedProjectAccent(project);
  const accentSolid = getAccentSolid(resolvedAccent);
  const titleStyle = getAccentTextStyle(resolvedAccent);
  const afterName = project.hideSeparator ? ' ' : '. ';

  const images = project.images ?? [project.image];
  const currentImage = images[currentIndex];
  const reveal = useReveal(currentImage);
  const { card, textMs } = useContext(LoadingContext);
  const textWaits = !reveal.shown && (card === 'text' || card === 'both');

  const cycleToNext = useCallback(() => {
    if (images.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % images.length);
  }, [images.length]);

  const handlePointerEnter = useCallback(() => {
    if (canHover !== true) return;
    setIsHovered(true);
    prefetchTimer.current = setTimeout(() => {
      prefetchProjectMedia(project);
    }, 100);
  }, [canHover, project]);

  const handlePointerLeave = useCallback(() => {
    setIsHovered(false);
    if (prefetchTimer.current) {
      clearTimeout(prefetchTimer.current);
      prefetchTimer.current = null;
    }
  }, []);

  return (
    <motion.div
      className={styles.wrapper}
      data-align={align}
      data-arrive={arrive}
      style={
        {
          '--project-accent': accentSolid,
          '--skeleton-color': accentSolid,
          '--card-order': order,
        } as React.CSSProperties
      }
    >
      <div className={styles.card}>

        <div className={styles.body}>

          <motion.div
            className={[
              styles.imageWrapper,
              (isHovered || canHover === false) && styles.imageWrapperActive,
            ]
              .filter(Boolean)
              .join(' ')}
            role="button"
            tabIndex={0}
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            onTapStart={() => !shouldReduceMotion && setIsPressed(true)}
            onTap={() => setIsPressed(false)}
            onTapCancel={() => setIsPressed(false)}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              if (onProjectClick) {
                onProjectClick(project);
              } else if (images.length > 1) {
                cycleToNext();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (onProjectClick) {
                  onProjectClick(project);
                } else if (images.length > 1) {
                  cycleToNext();
                }
              }
            }}
          >
            <motion.div
              className={styles.bgPlate}
              initial={{ scale: cardHover.restScale, opacity: 0 }}
              animate={
                canHover === false
                  ? { scale: 1, opacity: cardHover.bgOpacity }
                  : isHovered && canHover === true
                  ? { scale: 1, opacity: cardHover.bgOpacity }
                  : { scale: cardHover.restScale, opacity: 0 }
              }
              transition={
                canHover === true
                  ? {
                      opacity: { duration: cardHover.speed, ease: EASE_OUT_QUINT },
                      scale: cardHover.scaleTransition,
                    }
                  : { duration: 0 }
              }
            />
            <div className={styles.imageFade}>
              <motion.div
                className={styles.imageInner}
                animate={
                  isPressed && !shouldReduceMotion
                    ? { scale: t.pressScale, transition: t.press }
                    : { scale: t.restScale, transition: t.hover }
                }
                whileHover={
                  canHover === true && !shouldReduceMotion && !isPressed
                    ? { scale: t.hoverScale, transition: t.hover }
                    : undefined
                }
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={currentImage}
                    className={styles.imageFrame}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={fadeTransition}
                  >
                    <CardPhone
                      reveal={reveal}
                      eager={eager}
                      src={currentImage}
                      alt={`${project.name} - ${project.description}`}
                    />
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </div>
          </motion.div>
          <div className={styles.textBlock}>
            {SHOW_YEAR_TAG && project.cardYear ? (
              <YearTag year={project.cardYear} />
            ) : null}
            <motion.p
              className={styles.projectTitle}
              data-waiting={textWaits}
              style={{ '--shimmer-ms': `${textMs}ms` } as React.CSSProperties}
            >
              <span className={styles.projectName} style={titleStyle}>
                {project.name}
                {afterName}
              </span>
              <span className={styles.projectDescription}>
                {project.description}
              </span>
            </motion.p>
          </div>




        </div>
      </div>
    </motion.div>
  );
}
