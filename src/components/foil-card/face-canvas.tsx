'use client';

import { useEffect, useMemo, useRef } from 'react';
import { stopsOf } from '@/lib/css-color-stops';
import { registerFace, type Edition, type FaceHandle, type FaceParams } from './face-renderer';
import styles from './foil-card.module.css';

export type EditionParams = Omit<FaceParams, 'src' | 'colors'>;

/** One card face (accent ground, the phone, an edition shader over it) drawn by the shared renderer. */
export function FaceCanvas({
  accent,
  src,
  params,
}: {
  accent: string;
  src: string;
  params: EditionParams;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handle = useRef<FaceHandle | null>(null);
  const colors = useMemo(() => stopsOf(accent), [accent]);
  const live = useRef<FaceParams>({ ...params, src, colors });

  useEffect(() => {
    live.current = { ...params, src, colors };
    handle.current?.refresh();
  }, [params, src, colors]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    handle.current = registerFace(canvas, () => live.current);
    if (!handle.current) canvas.style.background = accent;
    return () => {
      handle.current?.dispose();
      handle.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- registered once; params flow through `live`
  }, []);

  const move = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    handle.current?.point(
      Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)),
      1 - Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)),
    );
  };

  return (
    <canvas
      ref={canvasRef}
      className={styles.face}
      aria-hidden="true"
      style={{ width: '100%', height: '100%', display: 'block' }}
      onPointerMove={move}
      onPointerLeave={() => handle.current?.leave()}
      onPointerCancel={() => handle.current?.leave()}
    />
  );
}

export type { Edition };
