'use client';

import { useState, type CSSProperties } from 'react';
import type { CanvasFrame as Frame } from './registry';
import { Checklist } from './checklist';
import { Select } from './select';
import { Stepper } from './stepper';
import { Switch } from './switch';
import styles from './canvas-shared.module.css';

/** One bordered frame, then its name and its few key settings underneath, the
 *  way a project page sets a picture and its label. `fluid` lets the frame
 *  fill its column at its aspect ratio; on the canvas view it is exactly its size. */
export function CanvasFrameView({ frame, fluid = false }: { frame: Frame; fluid?: boolean }) {
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries((frame.controls ?? []).map((c) => [c.key, c.value])),
  );
  const narrow = frame.width < 400;
  const size: CSSProperties = fluid
    ? {
        width: '100%',
        maxWidth: narrow ? frame.width : undefined,
        // a bare frame is as tall as its content, the way it sits on a page
        ...(frame.bare ? {} : { aspectRatio: `${frame.width} / ${frame.height}` }),
      }
    : { width: frame.width, height: frame.height };
  return (
    <figure className={styles.figure}>
      <div className={styles.frame} data-bare={frame.bare || undefined} style={size}>
        {frame.render(values)}
      </div>
      <figcaption data-pan>
        {frame.label}{' '}
        {/* a size means something only for a frame held to it */}
        {!frame.bare && (
          <span className={styles.dim}>
            {frame.width}×{frame.height}
          </span>
        )}
      </figcaption>
      {frame.controls && (
        <div className={styles.controls}>
          {frame.controls.map((c) =>
            c.kind === 'checklist' ? (
              <Checklist
                key={c.key}
                label={c.label}
                options={c.options ?? []}
                value={values[c.key]}
                onChange={(v) => setValues((s) => ({ ...s, [c.key]: v }))}
              />
            ) : c.kind === 'select' ? (
              <Select
                key={c.key}
                label={c.label}
                options={c.options ?? []}
                value={values[c.key]}
                onChange={(v) => setValues((s) => ({ ...s, [c.key]: v }))}
              />
            ) : c.kind === 'switch' ? (
              <Switch
                key={c.key}
                label={c.label}
                checked={values[c.key] === 1}
                onChange={(on) => setValues((s) => ({ ...s, [c.key]: on ? 1 : 0 }))}
              />
            ) : (
            <Stepper
              key={c.key}
              label={c.label}
              value={values[c.key]}
              min={c.min}
              max={c.max}
              step={c.step}
              onChange={(v) => setValues((s) => ({ ...s, [c.key]: v }))}
            />
            ),
          )}
        </div>
      )}
    </figure>
  );
}
