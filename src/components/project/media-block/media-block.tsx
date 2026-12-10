'use client';

import { useContext, useEffect, useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import { useReducedMotion } from 'motion/react';
import type { MediaBlock } from '@/data/projects';
import { ImageSkeleton, LoadingContext, useReveal } from '@/components/image-skeleton';
import { MediaGallery, type MediaGalleryHandle } from '@/components/project/media-gallery';
import { MediaLabel } from '@/components/project/media-label';
import styles from './media-block.module.css';

export interface ProjectMediaBlockProps {
  /** Body paragraph when there is no media */
  text?: string;
  media?: MediaBlock | MediaBlock[];
  /** Resolved project accent (gradient or solid). */
  accent: string;
  /** Single color for borders / color-mix (last gradient stop when accent is a gradient). */
  accentSolid: string;
}

/** how wide a project page draws a picture */
export const PROJECT_PICTURE_SIZES = '(max-width: 900px) 100vw, (max-width: 1280px) 65vw, 1024px';

function useInView(ref: React.RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return inView;
}

function ProjectImage({ src, alt, cover }: { src: string; alt: string; cover?: boolean }) {
  const { shown, ref, onLoad } = useReveal(src);
  const { style } = useContext(LoadingContext);
  // a traced outline sits where the picture will; the plain pulse fills the box
  const outline = style === 'silhouette' || style === 'shimmer';

  return (
    <>
      {style === 'pulse' && (
        <span className={styles.skeleton} data-loaded={shown} aria-hidden="true" />
      )}
      <div className={cover ? styles.frameCover : styles.frame}>
        {outline && <ImageSkeleton src={src} shown={shown} />}
        <Image
          ref={ref}
          src={src}
          alt={alt}
          fill
          sizes={PROJECT_PICTURE_SIZES}
          quality={90}
          className={styles.media}
          data-loaded={shown}
          data-cover={cover || undefined}
          onLoad={onLoad}
          // a picture that will not come must not leave its skeleton running
          onError={onLoad}
        />
      </div>
    </>
  );
}

function ProjectVideo({
  src,
  poster,
  loop = true,
  cover,
  scale,
  playbackRate,
  active,
}: {
  src: string;
  poster?: string;
  loop?: boolean;
  cover?: boolean;
  scale?: number;
  playbackRate?: number;
  /** In a gallery: play only while this is the picture in view. Left out, it plays once seen. */
  active?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inView = useInView(containerRef as React.RefObject<HTMLElement | null>);
  const [isLoaded, setIsLoaded] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setIsLoaded(false);
  }, [src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!inView || !video) return;
    video.preload = 'auto';
    video.playbackRate = playbackRate ?? 1;
    if (active === false) {
      video.pause();
    } else if (loop && !shouldReduceMotion) {
      video.play().catch(() => { });
    }
  }, [inView, loop, playbackRate, shouldReduceMotion, active]);

  return (
    <div ref={containerRef} className={cover ? styles.frameCover : styles.frame}>
      <span className={styles.skeleton} data-loaded={isLoaded} aria-hidden="true" />
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        preload="none"
        muted
        playsInline
        loop={loop}
        className={styles.media}
        data-loaded={isLoaded}
        data-cover={cover || undefined}
        data-scaled={scale ? true : undefined}
        style={scale ? ({ '--video-scale': scale } as CSSProperties) : undefined}
        onCanPlay={() => setIsLoaded(true)}
      />
    </div>
  );
}

/** One picture or video, however it is framed. */
function MediaItem({ item, active }: { item: MediaBlock; active?: boolean }) {
  return item.type === 'image' ? (
    <ProjectImage src={item.src} alt={item.alt ?? item.label ?? ''} cover={item.cover} />
  ) : (
    <ProjectVideo
      src={item.src}
      poster={item.poster}
      loop={item.loop}
      cover={item.cover}
      scale={item.scale}
      playbackRate={item.playbackRate}
      active={active}
    />
  );
}

export function ProjectMediaBlock({
  text,
  media,
  accent,
  accentSolid,
}: ProjectMediaBlockProps) {
  const items = media ? (Array.isArray(media) ? media : [media]) : [];
  const isGallery = items.length > 1;
  const total = items.length;
  const [index, setIndex] = useState(0);
  // the counter and caption turn once the pictures have landed, or at once on a click
  const [landed, setLanded] = useState(0);
  const gallery = useRef<MediaGalleryHandle>(null);

  useEffect(() => {
    setIndex(0);
    setLanded(0);
  }, [media]);

  const active = items[index];
  const caption = items[landed]?.label ?? text;
  const showMediaLabel = isGallery || Boolean(caption);

  const galleryHandlers = isGallery
    ? {
        current: landed + 1,
        total,
        // one on from the number on show
        onPrev: () => gallery.current?.goTo(landed - 1),
        onNext: () => gallery.current?.goTo(landed + 1),
      }
    : {};

  const mediaFrame = !active ? null : isGallery ? (
    <MediaGallery
      key={items.map((m) => m.src).join('|')}
      ref={gallery}
      count={total}
      index={index}
      onIndexChange={setIndex}
      onLand={setLanded}
      renderSlide={(i, state) => {
        const item = items[i];
        // an image stays once it has been seen; a video is dropped when it falls away
        const show = item.type === 'image' ? state.seen : state.mount;
        return (
          <div className={styles.container} data-cover={item.cover || undefined} data-gallery="true">
            {show && <MediaItem item={item} active={state.active} />}
          </div>
        );
      }}
    />
  ) : (
    <div className={styles.container} data-cover={active.cover || undefined}>
      <MediaItem item={active} />
    </div>
  );

  return (
    <div
      className={styles.block}
      style={
        { '--media-accent-color': accentSolid, '--skeleton-color': accentSolid } as CSSProperties
      }
    >
      {mediaFrame && (
        <div className={styles.frameLeadIn}>{mediaFrame}</div>
      )}
      {showMediaLabel && (
        <MediaLabel
          label={caption}
          accent={accent}
          {...galleryHandlers}
        />
      )}
    </div>
  );
}
