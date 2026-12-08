'use client';

import { forwardRef, useCallback, useEffect, useState, type ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { useDialKit, type DialConfig } from 'dialkit';
import { classic, scale } from 'torph';
import { TextMorph } from 'torph/react';
import { Carousel } from '@/components/carousel';
import { LiquidCard } from '@/components/liquid-card';
import type { Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { defaultTitleMorph, useTitleMorphDial, type TitleMorph } from './use-title-morph-dial';
import styles from './project-carousel.module.css';

/* torph 0.2 turned the old `scale` prop into a plugin, and a plugin list replaces the default */
const GROW_PLUGINS = [classic(), scale()];
const PLAIN_PLUGINS = [classic()];

/** Defaults match Bencho's shipped values; 50 on the 0..100 knobs is "as tuned". */
const carouselDialConfig = {
  float: [16, 0, 100],
  sink: [50, 0, 100],
  settle: [30, 0, 100],
  spread: [138, 0, 200],
  depth: [100, 0, 150],
  corner: [24, 0, 40],
  /** Seconds per full turn; 0 is off. */
  spin: [0, 0, 60],
  /** px between the bottom of the front card and the title, at any ring scale. */
  titleGap: [24, -40, 60],
} satisfies DialConfig;

/** As tuned by hand in the plush jungle. */
const carouselDefaults = {
  float: 16,
  sink: 50,
  settle: 30,
  spread: 138,
  depth: 100,
  corner: 24,
  spin: 0,
  titleGap: 24,
};
type CarouselDial = typeof carouselDefaults;

/** Which card was at the front when each persisted carousel last unmounted. */
const lastFront = new Map<string, number>();

/** The card a carousel with this `persistKey` will open on (0 if none yet),
 *  for a caller that shows its own title and needs it from the first frame. */
export function getPersistedFront(persistKey: string, count: number): number {
  return Math.min(lastFront.get(persistKey) ?? 0, Math.max(count - 1, 0));
}

export interface ProjectCarouselProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  projects: Project[];
  /** `solid` is the flat accent card; `liquid` is the WebGL plastic-bag card. */
  variant?: 'solid' | 'liquid';
  /** Places on the ring, if more than the cards (see Carousel `slots`): two cards on three places show a front and a flank, and stop at the ends. */
  slots?: number;
  /** Remember the front card under this key, so coming back from a project lands on it. */
  persistKey?: string;
  /** Custom card face (e.g. a prototype). Wins over `variant`. */
  renderFace?: (project: Project) => ReactNode;
  /** A shadow behind each card; turns the built-in neutral shadow off. */
  renderShadow?: (project: Project) => ReactNode;
  /** A shadow on the floor under the whole ring, told which card is in front. */
  renderFloor?: (projects: Project[], activeIndex: number) => ReactNode;
  /** False: no title under the ring, for a caller that shows its own. */
  showTitle?: boolean;
  /** What the title under the ring shows, told which card is in front.
   *  Unset, it is the front card's name, morphing as the ring turns. */
  renderTitle?: (projects: Project[], activeIndex: number) => ReactNode;
  /** Overrides the dial's spin (seconds per turn) — for fixed board states. */
  spin?: number;
  /** Register the DialKit panels for this instance. Off by default: the
   *  panels only mount on /plush-jungle, and one tuned instance per board is enough. */
  tunable?: boolean;
  onActiveChange?: (project: Project) => void;
  onProjectClick?: (project: Project) => void;
}

/** Card face for now: the project's accent. Later this becomes the device-framed image. */
function ProjectCardFace({ project }: { project: Project }) {
  const accent = useResolvedProjectAccent(project);
  return <div className={styles.face} style={{ background: accent }} />;
}

function LiquidCardFace({ project }: { project: Project }) {
  const accent = useResolvedProjectAccent(project);
  return <LiquidCard className={styles.face} accent={accent} />;
}

type ViewProps = Omit<ProjectCarouselProps, 'tunable'> & {
  dial: CarouselDial;
  morph: TitleMorph;
};

const ProjectCarouselView = forwardRef<HTMLDivElement, ViewProps>(
  function ProjectCarouselView(
    {
      dial,
      morph,
      projects,
      variant = 'solid',
      renderFace,
      renderShadow,
      renderFloor,
      renderTitle,
      showTitle = true,
      persistKey,
      slots,
      spin,
      onActiveChange,
      onProjectClick,
      className,
      style,
      ...motionProps
    },
    ref,
  ) {
    const [opensOn] = useState(() =>
      persistKey ? Math.min(lastFront.get(persistKey) ?? 0, projects.length - 1) : 0,
    );
    const [activeIndex, setActiveIndex] = useState(opensOn);
    const active = projects[activeIndex] ?? projects[0];

    /* the title swaps live; screen readers hear the name once the ring
       has stopped on it, not every card it passes during a drag */
    const [announced, setAnnounced] = useState(active.name);
    useEffect(() => {
      const id = setTimeout(() => setAnnounced(active.name), 300);
      return () => clearTimeout(id);
    }, [active.name]);

    const handleActive = useCallback(
      (i: number) => {
        setActiveIndex(i);
        if (persistKey) lastFront.set(persistKey, i);
        onActiveChange?.(projects[i]);
      },
      [onActiveChange, projects, persistKey],
    );
    const handleSelect = useCallback(
      (i: number) => onProjectClick?.(projects[i]),
      [onProjectClick, projects],
    );

    return (
      <motion.div
        ref={ref}
        {...motionProps}
        className={[styles.root, className].filter(Boolean).join(' ')}
        style={{
          ...style,
          ['--title-gap' as string]: `${dial.titleGap}px`,
        }}
      >
        <div className={styles.stage}>
          {renderFloor && (
            <div className={styles.floor} aria-hidden="true">
              {renderFloor(projects, activeIndex)}
            </div>
          )}
          <Carousel
            items={projects}
            getKey={(p) => p.id}
            getLabel={(p) => p.name}
            renderCard={(p) =>
              renderFace ? (
                renderFace(p)
              ) : variant === 'liquid' ? (
                <LiquidCardFace project={p} />
              ) : (
                <ProjectCardFace project={p} />
              )
            }
            opensOn={opensOn}
            slots={slots}
            bare={variant === 'liquid'}
            renderShadow={renderShadow ? (p) => renderShadow(p) : undefined}
            onActiveChange={handleActive}
            onSelect={handleSelect}
            float={dial.float}
            sink={dial.sink}
            settle={dial.settle}
            orbit={dial.spread}
            depth={dial.depth}
            corner={dial.corner}
            spin={spin ?? dial.spin}
          />
        </div>
        {showTitle && (
          <button
            type="button"
            className={[styles.title, renderTitle ? styles.titleCustom : null]
              .filter(Boolean)
              .join(' ')}
            onClick={() => onProjectClick?.(active)}
          >
            {renderTitle ? (
              renderTitle(projects, activeIndex)
            ) : (
              <TextMorph
                as="span"
                duration={morph.duration}
                ease={morph.ease}
                plugins={morph.scale ? GROW_PLUGINS : PLAIN_PLUGINS}
              >
                {active.name}
              </TextMorph>
            )}
          </button>
        )}
        <div role="status" className={styles.srOnly}>
          {announced}
        </div>
      </motion.div>
    );
  },
);

const TunedProjectCarousel = forwardRef<HTMLDivElement, Omit<ProjectCarouselProps, 'tunable'>>(
  function TunedProjectCarousel(props, ref) {
    const dial = useDialKit('Carousel', carouselDialConfig);
    const morph = useTitleMorphDial();
    return <ProjectCarouselView ref={ref} {...props} dial={dial} morph={morph} />;
  },
);

export const ProjectCarousel = forwardRef<HTMLDivElement, ProjectCarouselProps>(
  function ProjectCarousel({ tunable, ...props }, ref) {
    return tunable ? (
      <TunedProjectCarousel ref={ref} {...props} />
    ) : (
      <ProjectCarouselView ref={ref} {...props} dial={carouselDefaults} morph={defaultTitleMorph} />
    );
  },
);
