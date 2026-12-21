import Link from 'next/link';
import { ArchiveShell } from '@/components/ArchiveShell';
import styles from '@/styles/seedit/views/not-found.module.css';

// Next also renders this fallback while prerendering the directory routes.
// Keep it independent of request cookies and the indexer.
export default function NotFound() {
  return (
    <ArchiveShell old>
      <main className={styles.notFound}>
        <h1>Page not found</h1>
        <p><Link href="/">Return to all posts</Link> or <Link href="/search">search the archive</Link>.</p>
      </main>
    </ArchiveShell>
  );
}
