'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getImageProps } from 'next/image';
import { useReducedMotion } from 'motion/react';
import { FaceCanvas, loadFaceImage, PLATE_LOOK, type EditionParams } from '@/components/foil-card';
import { getProjectImages, type Project } from '@/data/projects';
import { useResolvedProjectAccent } from '@/hooks/use-resolved-project-accent';
import styles from './project-stack.module.css';

/** A card's edition, everything but where the image sits (the card works that out). */
export type CardLook = Omit<EditionParams, 'phoneW' | 'phoneX' | 'phoneY'>;

/** The home ring's own look: a foil plate at rest, holographic light under the pointer. */
export const IMAGE_LOOK: CardLook = { ...PLATE_LOOK, edition: 'plate' };

/** Where the shader puts an image: its width in card widths, its centre's
 *  shift from the card's in card widths, and its top in card heights. */
type Frame = Pick<EditionParams, 'phoneW' | 'phoneX' | 'phoneY'>;

interface Layer {
  id: number;
  /** the image as the optimiser serves it, at the size the card needs */
  url: string;
  /** set once the image is on the GPU; the layer mounts then */
  frame: Frame | null;
  /** mounted and fading in (or in) */
  ready: boolean;
}

const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

/** A random image of the project's that is not `current`. */
function pick(images: string[], current: string | null): string {
  if (images.length < 2) return images[0];
  let next = current;
  while (next === current) next = images[Math.floor(Math.random() * images.length)];
  return next!;
}

/** The image covering the card (as `object-fit: cover` would), then scaled
 *  `zoom` times about the spot (x, y) of the card, both 0..1. Scaling about a
 *  point inside the card keeps it covered, so any spot is safe. */
function framing(image: number, card: number, zoom: number, x: number, y: number): Frame {
  const coverW = Math.max(1, image / card);
  const coverH = Math.max(1, card / image);
  const w = coverW * zoom;
  const left = x + zoom * (0.5 - coverW / 2 - x);
  const top = y + zoom * (0.5 - coverH / 2 - y);
  return { phoneW: w, phoneX: left + w / 2 - 0.5, phoneY: top };
}

/** The optimised URL for an image `px` wide (getImageProps' src is the 2x of `width`). */
function optimised(src: string, px: number): string {
  const w = Math.ceil(px / 2);
  return getImageProps({ src, alt: '', width: w, height: w }).props.src;
}

function LayerFace({
  accent,
  url,
  look,
  frame,
  onMounted,
}: {
  accent: string;
  url: string;
  look: CardLook;
  frame: Frame;
  onMounted: () => void;
}) {
  const params = useMemo<EditionParams>(() => ({ ...look, ...frame }), [look, frame]);
  /* a frame after it mounts, so it fades in rather than popping */
  useEffect(() => {
    const r = requestAnimationFrame(onMounted);
    return () => cancelAnimationFrame(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);
  return <FaceCanvas accent={accent} src={url} params={params} />;
}

export interface ImageCardProps {
  project: Project;
  /** The zoom range: each image is shown this many times bigger than it
   *  takes to cover the card, about a random spot, so a piece of the
   *  interface reads up close instead of the whole screen small. 1 turns it off. */
  zoom?: [number, number];
  /** The edition drawn over the image (intensity 0 is the plain image). */
  look?: CardLook;
  /** Hold the current image (someone is using the cards). */
  paused?: boolean;
  /** ms between images. */
  period?: number;
  /** Extra ms before this card's first change, so cards don't all change at once. */
  delay?: number;
  /** The card's width in px; the image is asked for at this times the zoom. */
  width: number;
}

/** A card face that shows a random image from the project (never a video),
 *  zoomed in on a random spot of it, under the home cards' Balatro edition
 *  (drawn by the shared face renderer), and fades to another every `period`
 *  unless paused or the person asked for reduced motion. The next image is
 *  on the GPU before it fades in over the current one, so there is never a
 *  blank or half-loaded frame; one that fails to load is skipped. Until the
 *  first one is in, the card is the project's colour. It fills its parent. */
export function ImageCard({
  project,
  zoom = [2.4, 3.2],
  look = IMAGE_LOOK,
  paused = false,
  period = 5000,
  delay = 0,
  width,
}: ImageCardProps) {
  const accent = useResolvedProjectAccent(project);
  const reduce = useReducedMotion();
  const images = useMemo(() => getProjectImages(project), [project]);
  const [layers, setLayers] = useState<Layer[]>([]);
  const face = useRef<HTMLSpanElement | null>(null);
  const current = useRef<string | null>(null);
  const nextId = useRef(0);
  const [zMin, zMax] = zoom;
  /* asked for at the most it can be zoomed (a 4:3 image on a square card,
     at 2x), so it is never soft; the shader caps it at 2048 */
  const px = Math.min(2048, Math.ceil(width * Math.max(zMax, 1) * (4 / 3) * 2));

  const show = useCallback(
    (src: string) => {
      current.current = src;
      const id = nextId.current++;
      const url = optimised(src, px);
      const el = face.current;
      const card = el && el.clientHeight ? el.clientWidth / el.clientHeight : 1;
      /* a spot well off the margins, where screenshots are mostly empty */
      const z = between(zMin, zMax);
      const x = between(0.15, 0.85);
      const y = between(0.15, 0.85);
      /* a layer still loading is dropped: only the newest pick matters */
      setLayers((ls) => [...ls.filter((l) => l.ready), { id, url, frame: null, ready: false }]);
      loadFaceImage(url).then((aspect) =>
        setLayers((ls) => {
          if (!ls.some((l) => l.id === id)) return ls;
          /* it failed: keep what is showing */
          if (aspect == null) return ls.filter((l) => l.id !== id);
          return ls.map((l) => (l.id === id ? { ...l, frame: framing(aspect, card, z, x, y) } : l));
        }),
      );
    },
    [zMin, zMax, px],
  );

  /* the first image is picked after mount, so the server and the first
     client render agree (both are the bare colour) */
  useEffect(() => {
    if (!images.length) return;
    const t = setTimeout(() => show(pick(images, null)), 0);
    return () => clearTimeout(t);
  }, [images, show]);

  useEffect(() => {
    if (paused || reduce || images.length < 2) return;
    let iv: ReturnType<typeof setInterval> | undefined;
    const t = setTimeout(() => {
      show(pick(images, current.current));
      iv = setInterval(() => show(pick(images, current.current)), period);
    }, period + delay);
    return () => {
      clearTimeout(t);
      if (iv) clearInterval(iv);
    };
  }, [paused, reduce, images, period, delay, show]);

  return (
    <span ref={face} className={styles.imageFace} style={{ background: accent }} aria-hidden="true">
      {layers.map(
        (l) =>
          l.frame && (
            <span
              key={l.id}
              className={styles.imageLayer}
              data-ready={l.ready}
              onTransitionEnd={(e) => {
                if (e.target !== e.currentTarget || e.propertyName !== 'opacity' || !l.ready) return;
                /* this one is fully in: the ones under it can go */
                setLayers((ls) => {
                  const at = ls.findIndex((x) => x.id === l.id);
                  return at > 0 ? ls.slice(at) : ls;
                });
              }}
            >
              <LayerFace
                accent={accent}
                url={l.url}
                look={look}
                frame={l.frame}
                onMounted={() =>
                  setLayers((ls) => ls.map((x) => (x.id === l.id ? { ...x, ready: true } : x)))
                }
              />
            </span>
          ),
      )}
    </span>
  );
}
