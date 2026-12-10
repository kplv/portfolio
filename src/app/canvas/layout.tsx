import { notFound } from 'next/navigation';

/* Dev only. The canvas (component workspace) exists in `next dev`; a production
   build answers 404. */
export default function CanvasLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === 'production') notFound();
  return children;
}
