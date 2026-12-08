'use client';

import { BleedShadow, FoilCardFace, type Framing } from '@/components/foil-card';
import type { Project } from '@/data/projects';
import styles from './project-stack.module.css';

/** The home card's look (foil face, lit edge, bleed shadow) at any size:
 *  it fills its parent, which sets the width, height and corner. */
export function StackCard({
  project,
  framing,
  shadow = true,
}: {
  project: Project;
  framing?: Framing;
  /** The Bleed glow under the card; off for small cards, where it is mud. */
  shadow?: boolean;
}) {
  return (
    <span className={styles.card}>
      {shadow ? <BleedShadow project={project} /> : null}
      <span className={styles.cardFace}>
        <FoilCardFace project={project} framing={framing} />
      </span>
    </span>
  );
}
