import type { ReactNode } from 'react';

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ ui: 'modern' }, { ui: 'old' }];
}

export default function DirectoryVariant({ children }: { children: ReactNode }) {
  return children;
}
