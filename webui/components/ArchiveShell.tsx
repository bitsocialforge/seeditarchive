import type { ReactNode } from 'react';
import { isOldInterface } from '@/lib/interface';
import app from '@/styles/seedit/app.module.css';
import { SiteFooter } from './SiteFooter';

/** Cached directory routes pass their static variant. Only request-rendered pages read the cookie. */
export async function ArchiveShell({ children, old }: { children: ReactNode; old?: boolean }) {
  const classic = old ?? await isOldInterface();
  return (
    <div className={`${app.app} light ${classic ? 'classic' : 'modern'}`}>
      {children}
      <SiteFooter />
    </div>
  );
}
