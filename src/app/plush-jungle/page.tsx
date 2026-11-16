import { notFound } from 'next/navigation';
import { PlushJungle } from '@/plush-jungle/plush-jungle';

export const metadata = { title: 'Plush jungle (dev)', robots: { index: false, follow: false } };

export default async function PlushJunglePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  if (process.env.NODE_ENV === 'production') notFound();
  const { view } = await searchParams;
  return <PlushJungle initialView={view === 'canvas' ? 'canvas' : 'page'} />;
}
