import { notFound } from 'next/navigation';

/* Dev only. The plush jungle (component workspace) exists in `next dev`; a production
   build answers 404. The DialKit panels are toggled from the toolbar's
   toolbar (Dials) so they never cover the frames by default. */
export default function PlushJungleLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === 'production') notFound();
  return children;
}
