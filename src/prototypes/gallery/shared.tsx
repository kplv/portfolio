'use client';

/* Shared pieces for the three gallery directions: the sample pictures, one
   slide, the "click the sides" behaviour, and the shell that puts the real
   MediaLabel (arrows, counter, caption) under whatever moves. */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import Image from 'next/image';
import type { MediaBlock } from '@/data/projects';
import { getAccentSolid, projects } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import { MediaLabel } from '@/components/project/media-label';
import styles from './gallery.module.css';

export type Item = MediaBlock & { type: 'image' | 'video' };

const trade = projects.find((p) => p.slug === 'trade-republic')!;
const ostrom = projects.find((p) => p.slug === 'ostrom')!;

const mediaOf = (slug: typeof trade) =>
  (slug.sections ?? [])
    .flatMap((s) => s.blocks)
    .flatMap((b) => (b.type === 'media' ? (Array.isArray(b.media) ? b.media : [b.media]) : []))
    .filter((m): m is Item => m.type === 'image' || m.type === 'video');

/** Real pictures from the Trade Republic page (4:3), then two real videos from
 *  Ostrom, so the gallery is judged with both kinds of media. */
export const SAMPLE_ITEMS: Item[] = [
  ...mediaOf(trade).filter((m) => m.type === 'image').slice(0, 4),
  ...mediaOf(ostrom).filter((m) => m.type === 'video').slice(0, 2),
];

/** One slide. Media is only put in the page once the slide is `near` the
 *  one in view (`mount`), so a long gallery doesn't fetch every picture up
 *  front; images stay once seen, a video is dropped again when it falls away.
 *  A video plays only while it is `active`. */
export function Slide({
  item,
  mount,
  active,
  style,
}: {
  item: Item;
  mount: boolean;
  active: boolean;
  style?: CSSProperties;
}) {
  const [seen, setSeen] = useState(false);
  if (mount && !seen) setSeen(true);
  const show = item.type === 'image' ? seen : mount;
  return (
    <div className={styles.slide} style={style}>
      {show &&
        (item.type === 'image' ? (
          <Image
            src={item.src}
            alt={item.alt ?? item.label ?? ''}
            fill
            sizes="(max-width: 900px) 100vw, 900px"
            unoptimized
            draggable={false}
            className={styles.image}
          />
        ) : (
          <SlideVideo item={item} active={active} />
        ))}
    </div>
  );
}

function SlideVideo({
  item,
  active,
}: {
  item: Extract<Item, { type: 'video' }>;
  active: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (active && !reduce) v.play().catch(() => {});
    else v.pause();
  }, [active, reduce]);
  return (
    <video
      ref={ref}
      src={item.src}
      poster={item.poster}
      muted
      playsInline
      loop={item.loop ?? true}
      preload={active ? 'auto' : 'metadata'}
      draggable={false}
      className={styles.video}
    />
  );
}

export type Side = 'left' | 'right' | null;

/** Click the left or right edge of a gallery to go back or forward.
 *  Mouse and pen only (a finger already swipes), and not after a drag.
 *  Over a live edge the cursor turns into a hand (see the CSS). Spread `bind` on the element that holds the slides. */
export function useSideClick({
  zone,
  canPrev,
  canNext,
  onPrev,
  onNext,
}: {
  /** how much of each edge counts, 0 to 0.5 */
  zone: number;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const [side, setSide] = useState<Side>(null);
  const down = useRef<{ x: number; y: number } | null>(null);

  const sideAt = (e: React.PointerEvent | React.MouseEvent): Side => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = (e.clientX - r.left) / r.width;
    if (f < zone && canPrev) return 'left';
    if (f > 1 - zone && canNext) return 'right';
    return null;
  };

  const bind = {
    'data-side': side ?? undefined,
    onPointerMove: (e: React.PointerEvent) => {
      const next = e.pointerType === 'touch' ? null : sideAt(e);
      if (next !== side) setSide(next);
    },
    onPointerLeave: () => setSide(null),
    onPointerDown: (e: React.PointerEvent) => {
      down.current = { x: e.clientX, y: e.clientY };
    },
    onClick: (e: React.MouseEvent) => {
      const d = down.current;
      down.current = null;
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return;
      if ((e.nativeEvent as PointerEvent).pointerType === 'touch') return;
      const s = sideAt(e);
      if (s === 'left') onPrev();
      else if (s === 'right') onNext();
    },
  };
  return { bind };
}

/** The label under every direction: the real MediaLabel, so the arrows,
 *  counter and caption read exactly as they will on the page. */
export function GalleryShell({
  items,
  index,
  onPrev,
  onNext,
  children,
}: {
  items: Item[];
  index: number;
  onPrev: () => void;
  onNext: () => void;
  children: ReactNode;
}) {
  const accent = useResolvedProjectAccent(trade);
  const accentSolid = getAccentSolid(accent);
  return (
    <div
      className={styles.shell}
      style={{ '--media-accent-color': accentSolid } as CSSProperties}
    >
      {children}
      <MediaLabel
        label={items[index]?.label}
        accent={accent}
        current={index + 1}
        total={items.length}
        onPrev={onPrev}
        onNext={onNext}
      />
    </div>
  );
}
