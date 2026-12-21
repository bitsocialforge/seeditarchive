import { ArchiveShell } from '@/components/ArchiveShell';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Chrome } from '@/components/seedit/Chrome';
import { publicApiBase } from '@/lib/api';
import { formattedDate } from '@/lib/seedit';
import { siteName, siteTitle, snapshotsUrl } from '@/lib/site';
import { formatBytes, getSnapshotManifest, shellWord, snapshotBase, type SnapshotManifest } from '@/lib/snapshot';
import ax from '@/styles/archive.module.css';
import header from '@/styles/seedit/components/header.module.css';
import staticPage from '@/styles/seedit/components/static-page.module.css';

// Request time, like /legal: the operator's env decides what this page offers.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: `FAQ · ${siteTitle}` },
  description: `Download the whole ${siteName} and run your own copy of it.`,
  alternates: { canonical: '/faq' },
  openGraph: { url: '/faq' },
};

const SOURCE_REPO = 'https://github.com/bitsocialforge/seeditarchive';
const INDEXER_REPO = 'https://github.com/bitsocialnet/bitsocial-indexer';
const CLI_REPO = 'https://github.com/bitsocialnet/bitsocial-cli';

/** What each snapshot file holds, by its name in the manifest. */
const FILE_LABELS: Record<string, string> = {
  'comments.jsonl.gz': 'every post and comment',
  'communities.jsonl.gz': 'every community',
};

const SECTIONS = [
  { id: 'download', title: 'How do I download the whole archive?' },
  { id: 'run-your-own', title: 'How do I run my own archive?' },
] as const;

const records = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'record' : 'records'}`;

/** Seedit's static-page table of contents, floated beside the prose. */
function Toc() {
  return (
    <div className={staticPage.toc}>
      <ul>
        {SECTIONS.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`}>{section.title}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SnapshotFiles({ manifest, base }: { manifest: SnapshotManifest | null; base: string }) {
  // Without a readable manifest, still list the files the engine always writes.
  const files = manifest?.files ?? Object.keys(FILE_LABELS).map((name) => ({ name, url: `${base}${name}`, records: null, bytes: null }));
  return (
    <ul>
      {files.map((file) => (
        <li key={file.name}>
          <a href={file.url}>
            <code>{file.name}</code>
          </a>
          {FILE_LABELS[file.name] ? `: ${FILE_LABELS[file.name]}` : null}
          {file.records !== null && file.bytes !== null ? ` (${records(file.records)}, ${formatBytes(file.bytes)})` : null}
        </li>
      ))}
      <li>
        <a href={`${base}manifest.json`}>
          <code>manifest.json</code>
        </a>
        : record counts and SHA-256 checksums of the files above
      </li>
    </ul>
  );
}

function Download({ manifest }: { manifest: SnapshotManifest | null }) {
  if (!snapshotsUrl) {
    return (
      <section id="download">
        <h2>{SECTIONS[0].title}</h2>
        <p>This instance does not publish downloadable snapshots.</p>
      </section>
    );
  }
  const base = snapshotBase(snapshotsUrl);
  return (
    <section id="download">
      <h2>{SECTIONS[0].title}</h2>
      <p>
        Everything {siteName} serves is published as one download, regenerated every day
        {manifest ? <> (last on {formattedDate(manifest.createdAt)})</> : null}. The files are in{' '}
        <a href={base}>{base}</a>:
      </p>
      <SnapshotFiles manifest={manifest} base={base} />
      <p>
        Each file is gzip-compressed JSON Lines: one record per line, in the same shape as the{' '}
        {siteName} API. To download them and check them against the manifest (the check uses{' '}
        <code>jq</code>):
      </p>
      <pre className={ax.command}>
        {`d=snapshot-$(date -u +%F) && mkdir "$d" && cd "$d" &&
curl -fO ${base}comments.jsonl.gz &&
curl -fO ${base}communities.jsonl.gz &&
curl -fO ${base}manifest.json &&
jq -r '.files | to_entries[] | "\\(.value.sha256)  \\(.key)"' manifest.json | sha256sum -c - && gunzip -c comments.jsonl.gz | head -n 1`}
      </pre>
      <p>
        Each new snapshot replaces the previous one on the server, so to keep a history, run these
        commands on a schedule: each run downloads into a new dated folder and leaves the earlier
        ones alone. Keep a folder only if the check reports OK for both files. Posts removed by moderators, deleted by their authors or taken down on
        request are kept as empty placeholders, as they are on this site (see{' '}
        <Link href="/legal#snapshots">legal</Link>).
      </p>
    </section>
  );
}

function RunYourOwn() {
  // A new copy starts from this archive's latest snapshot when it publishes one.
  const snapshot = snapshotsUrl ? snapshotBase(snapshotsUrl) : '';
  // The trailing && keeps the indexer from starting after a failed import.
  const importLine = snapshot
    ? `\ndocker compose run --rm server node dist/import-snapshot.js ${shellWord(snapshot)} &&`
    : '';
  return (
    <section id="run-your-own">
      <h2>{SECTIONS[1].title}</h2>
      <p>
        {siteName} is free software, and anyone can run a copy of it. The more independent archives
        there are, the harder it is for a post to be lost. A copy has three parts:
      </p>
      <ul>
        <li>
          <a href={CLI_REPO}>bitsocial-cli</a>: a Bitsocial node. The archive reads the communities
          through it.
        </li>
        <li>
          <a href={INDEXER_REPO}>bitsocial-indexer</a>: the crawler, database and API, published as the
          Docker image <code>ghcr.io/bitsocialnet/bitsocial-indexer</code>.
        </li>
        <li>
          <a href={SOURCE_REPO}>bitsocialforge/seeditarchive</a>: this site&apos;s source, with the list
          of communities, the Docker Compose file for the indexer and this web UI.
        </li>
      </ul>
      <p>On a Linux server with Node.js and Docker:</p>
      <ol>
        <li>
          Start a node and leave it running. The indexer connects to it on{' '}
          <code>ws://localhost:9138</code>.
          <pre className={ax.command}>
            {`npm install -g @bitsocial/bitsocial-cli
bitsocial daemon`}
          </pre>
        </li>
        <li>
          Start the indexer. <code>config/communities.json</code> lists the communities it crawls.
          Copy <code>.env.example</code> to <code>.env</code> and set <code>SITE_URL</code> and{' '}
          <code>ALLOWED_ORIGINS</code> in it to your own domain.
          <pre className={ax.command}>
            {`git clone ${SOURCE_REPO}.git
cd seeditarchive
cp .env.example .env
nano .env${importLine}
docker compose up -d
curl http://127.0.0.1:4002/api/health`}
          </pre>
        </li>
        <li>
          Start the web UI and point it at your API. <code>webui/.env.example</code> lists its
          settings, such as <code>SITE_NAME</code> and <code>SNAPSHOTS_URL</code>.
          <pre className={ax.command}>
            {`cd webui
npm ci
npm run build
INDEXER_API=http://127.0.0.1:4002 npm start`}
          </pre>
        </li>
      </ol>
      <p>
        <a href={`${SOURCE_REPO}/blob/master/DEPLOY.md`}>DEPLOY.md</a> covers the rest of a public
        setup: TLS, DNS, hosting the web UI and publishing your own daily snapshots.
      </p>
      {snapshot ? (
        <p>
          The <code>import-snapshot</code> line loads {siteName}&apos;s latest snapshot into the new
          database, so your copy also keeps the posts that are already gone from the communities.
          Without it, a new copy archives the communities only from the day it starts. The import
          checks every file against the snapshot&apos;s manifest and refuses a database that already
          holds anything, so it has to run before the first <code>docker compose up</code>. If it
          fails, the <code>&amp;&amp;</code> keeps the indexer from starting. A failed import leaves the
          database empty, so you can fix the cause and run both lines again.
        </p>
      ) : (
        <p>A new copy starts empty and archives the communities from the day it starts.</p>
      )}
      {publicApiBase ? (
        <p>
          You can also build on the API without running anything:{' '}
          <a href={`${publicApiBase}/api/health`}>{publicApiBase}</a> serves the same data as JSON to
          your own server or scripts. The endpoints are listed in the{' '}
          <a href={`${INDEXER_REPO}#api`}>bitsocial-indexer README</a>.
        </p>
      ) : null}
    </section>
  );
}

export default async function FaqPage() {
  const manifest = await getSnapshotManifest();
  // Seedit's static-page (about/FAQ) layout: its wiki-style prose column.
  return (
    <ArchiveShell>
      <Chrome pageNameIsHeading pageName={<span className={header.lowercase}>FAQ</span>} />
      <div className={`${staticPage.content} document-page`}>
        <article className={`${staticPage.about} ${ax.legal} ${ax.faq}`}>
          <Toc />
          <p>Downloading {siteName} and running your own copy.</p>
          <Download manifest={manifest} />
          <RunYourOwn />
        </article>
      </div>
    </ArchiveShell>
  );
}
