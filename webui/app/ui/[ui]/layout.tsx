import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getCommunities } from '@/lib/api';

// With no build-time indexer, let the first request populate the cache instead
// of publishing a fresh outage notice for every variant.
export async function generateStaticParams() {
  return await getCommunities() ? [{ ui: 'modern' }, { ui: 'old' }] : [];
}

export default async function DirectoryVariant({ children, params }: { children: ReactNode; params: Promise<{ ui: string }> }) {
  const { ui } = await params;
  if (ui !== 'modern' && ui !== 'old') notFound();
  return children;
}
