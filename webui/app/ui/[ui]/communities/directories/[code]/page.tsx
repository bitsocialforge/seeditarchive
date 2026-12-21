import { ArchiveShell } from '@/components/ArchiveShell';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ApiDown } from '@/components/Notice';
import { Chrome } from '@/components/seedit/Chrome';
import { DirectoryCandidates } from '@/components/seedit/Directories';
import { DirectoryTitleBox, LargeButton, MobileLargeButton, Sidebar, SidebarSearch } from '@/components/seedit/Sidebar';
import { getCommunities } from '@/lib/api';
import { type Directory, directories, directoryListPath, getDirectory, seeditCodeUrl } from '@/lib/directories';
import layout from '@/styles/seedit/components/feed-layout.module.css';

export const revalidate = 300;

export function generateStaticParams() {
  return directories.map(({ code }) => ({ code }));
}

type Params = { params: Promise<{ ui: string; code: string }> };

const resolve = async (params: Params['params']): Promise<Directory> => getDirectory(decodeURIComponent((await params).code)) ?? notFound();

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const dir = await resolve(params);
  const title = `s/${dir.code} - Directories`;
  const description = `Every community that has competed for Seedit's s/${dir.code}, in Seedit's rank order.`;
  return { title, description, alternates: { canonical: directoryListPath(dir.code) }, openGraph: { title, description } };
}

export default async function DirectoryPage({ params }: Params) {
  const [dir, res] = await Promise.all([resolve(params), getCommunities()]);
  const old = (await params).ui === 'old';
  const chrome = <Chrome old={old} active={dir.code} pageNameIsHeading pageName={<Link href={directoryListPath(dir.code)}>directories</Link>} />;

  // Without the API every candidate would read "not archived yet".
  if (!res) {
    return (
      <ArchiveShell old={old}>
        {chrome}
        <div className={`${layout.content} archive-page`}>
          <ApiDown />
        </div>
      </ArchiveShell>
    );
  }

  const communities = new Map(res.communities.map((c) => [c.address, c]));
  return (
    <ArchiveShell old={old}>
      {chrome}
      <div className={`${layout.content} archive-page`}>
        <div className={`${layout.sidebar} rail`}>
          <Sidebar>
            <SidebarSearch old={old} />
            <LargeButton href={seeditCodeUrl(dir.code)}>Open in Seedit</LargeButton>
            <DirectoryTitleBox dir={dir} communities={communities} />
          </Sidebar>
        </div>
        <div className={layout.feed}>
          <MobileLargeButton href={seeditCodeUrl(dir.code)}>Open in Seedit</MobileLargeButton>
          <DirectoryCandidates directory={dir} communities={communities} />
        </div>
      </div>
    </ArchiveShell>
  );
}
