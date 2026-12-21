import { getCommunities } from '@/lib/api';
import { communityPath } from '@/lib/paths';
import { getShortDisplayAddress } from '@/lib/seedit';
import Link from 'next/link';
import { codePath, directories, DIRECTORY_INDEX_PATH } from '@/lib/directories';
import { interfaceCookie } from '@/lib/interface';
import { InterfaceChoices } from './InterfaceChoices';
import { siteName, snapshotsUrl } from '@/lib/site';
import type { ChromeProps } from './Chrome';
import { CompassIcon, HomeIcon, InfoIcon, MenuIcon, SearchIcon, SettingsIcon } from './Icons';

export function InterfaceSettings({ old = false }: { old?: boolean }) {
  return (
    <>
      <button className="settings-trigger" type="button" popoverTarget="archive-settings" aria-label="Settings">
        {!old && <SettingsIcon />} <span>Settings</span>
      </button>
      <div popover="auto" id="archive-settings">
        <InterfaceChoices old={old} cookieName={interfaceCookie} />
      </div>
    </>
  );
}

async function CommunityLinks() {
  const communities = (await getCommunities())?.communities;
  if (!communities?.length) return null;
  return (
    <>
      <h2>Communities</h2>
      {communities.map(({ address }) => (
        <Link key={address} href={communityPath(address)} prefetch={false}>s/{getShortDisplayAddress(address)}</Link>
      ))}
    </>
  );
}

export function ModernChrome({ active, pageName, pageNameIsHeading, tabs = [], search }: ChromeProps) {
  const Heading = pageNameIsHeading ? 'h1' : 'div';
  const navigation = (
    <>
      <Link href="/" aria-current={active === 'home' ? 'page' : undefined}><HomeIcon /> All posts</Link>
      <Link href={DIRECTORY_INDEX_PATH}><CompassIcon /> Directories</Link>
      <Link href="/faq"><InfoIcon /> Archive FAQ</Link>
      {snapshotsUrl && <Link href="/faq#download">Download archive</Link>}
      <h2>Browse by topic</h2>
      {directories.filter((dir) => dir.boards.length).map(({ code, title }) => (
        <Link key={code} prefetch={false} href={codePath(code)} title={title} aria-current={active === code ? 'page' : undefined}>
          <span className="topic-icon">{code.slice(0, 1)}</span> s/{code}
        </Link>
      ))}
    </>
  );
  return (
    <>
      <header className="masthead">
        <button type="button" popoverTarget="browse" aria-label="Browse archive"><MenuIcon /></button>
        <Link className="wordmark" href="/" aria-label={`${siteName} home`}>
          <img src="/assets/sprout/sprout.png" width="24" height="39" alt="" />
          <img src="/assets/sprout/seedit-text-light.svg" width="79" height="25" alt="Seedit" />
          <span>archive</span>
        </Link>
        <form action="/search" method="get" role="search" className="header-search">
          <input type="search" name="q" placeholder="Search the archive" aria-label="Search the archive" defaultValue={search?.query} />
          {search && search.sort !== 'relevance' && <input type="hidden" name="sort" value={search.sort} />}
          {search && search.time !== 'all' && <input type="hidden" name="t" value={search.time} />}
          <SearchIcon />
          <input type="submit" value="" aria-label="Search" />
        </form>
        <InterfaceSettings />
      </header>
      <nav className="topics" aria-label="Archive">{navigation}</nav>
      <nav className="topics" id="browse" popover="auto" aria-label="Browse archive">{navigation}<CommunityLinks /></nav>
      {(pageName || active === 'home') && (
        <div className="page-heading">
          <Heading>{pageName || 'All posts'}</Heading>
          {tabs.length > 1 && (
            <nav aria-label="Sort posts">
              {tabs.map(({ label, selected, href }) => (
                <Link key={label} href={href} aria-current={selected ? 'page' : undefined}>
                  {label === 'comments' ? 'Most commented' : label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      )}
    </>
  );
}
