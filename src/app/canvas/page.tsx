import { notFound } from 'next/navigation';
import { CanvasBoard } from '@/canvas/board';

export const metadata = { title: 'Canvas (dev)', robots: { index: false, follow: false } };

export default async function CanvasPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  if (process.env.NODE_ENV === 'production') notFound();
  const { view } = await searchParams;
  return <CanvasBoard initialView={view === 'canvas' ? 'canvas' : 'page'} />;
}
