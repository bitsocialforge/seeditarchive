import type { Page } from 'playwright';
import type { PerfConfig, ScenarioContext } from './types.mts';
import assert from 'node:assert/strict';
import { communityAddress, communityTitle, startFixtureApi, threadCid, threadTitle } from './fixture-api.mts';

const archiveRoutes = false;
const communityPath = archiveRoutes ? `/${communityAddress}` : `/p/${communityAddress}`;
const threadPath = archiveRoutes ? `/${communityAddress}/thread/${threadCid}` : `/c/${threadCid}`;

// These are initial, deliberately generous development budgets, not production SLAs.
// The shared runner records each sample and fails missing collector/timing coverage.
const navigationBudget = { maxCommits: 60, maxRenderMs: 250, maxActionMs: 10000 };
// A native search submit hydrates a whole new document (~180 elements), unlike
// client-side navigations. At 4x CPU, dev hydration measured ~47 ms locally and
// 100-111 ms on CI; a profiling production build took 7-10 ms.
const documentHydrationBudget = { ...navigationBudget, maxRenderMs: 400 };

async function expectPosts(page: Page, count: number) {
  await page.locator('.post-title').first().waitFor({ state: 'visible' });
  assert.equal(await page.locator('.post-title').count(), count, 'Expected populated fixture results');
  assert.equal(await page.getByText('The indexer API isn’t reachable.').count(), 0);
}

// Server-rendered content satisfies page assertions before React hydrates a
// new document; PerfBoundary wraps the root layout, so its first commit marks hydration.
async function waitForHydration(page: Page) {
  await page.waitForFunction(() => window.__REACT_PERF__?.snapshot().profilerSupported, null, { polling: 100 });
}

async function prepare({ page }: ScenarioContext) {
  await page.addInitScript(() => { window.__PROFILING__ = true; });
}

const config: PerfConfig = {
  targets: [{
    name: 'webui',
    setup: () => startFixtureApi(),
    server: {
      command: ['node', 'node_modules/next/dist/bin/next', 'dev', '--hostname', '127.0.0.1', '--port', '{port}'],
      env: { NEXT_PUBLIC_REACT_PERF: '1', REACT_PERF_SCENARIO: '1', NEXT_TELEMETRY_DISABLED: '1' },
      readyPath: '/',
    },
    scenarios: [
      {
        name: 'populated-navigation',
        path: '/',
        prepare,
        async run({ page, measure, origin }) {
          await expectPosts(page, 3);
          await measure('open-community', async () => {
            await page.locator('.community-list a').click();
            await page.waitForURL(`${origin}${communityPath}`);
            await page.getByRole('heading', { name: communityTitle, exact: true }).waitFor();
            await expectPosts(page, 3);
          }, navigationBudget);
          await measure('open-thread', async () => {
            await page.getByRole('link', { name: threadTitle, exact: true }).click();
            await page.waitForURL(`${origin}${threadPath}`);
            await page.getByRole('heading', { name: threadTitle, exact: true }).waitFor();
            await page.getByText('Fixture reply 2', { exact: true }).waitFor();
            assert.equal(await page.locator('.reply').count(), 2);
          }, navigationBudget);
          if (archiveRoutes) {
            await measure('open-reply-permalink', async () => {
              await page.locator('.permalink').first().click();
              await page.waitForURL(`${origin}/${communityAddress}/thread/perf-reply-001`);
              await page.locator('#pperf-reply-001.reply-target').waitFor();
              await page.getByText('Fixture reply 1', { exact: true }).waitFor();
            }, { ...navigationBudget, components: { ReplyTarget: { minUpdates: 1, maxUpdates: 3 } } });
          }
        },
      },
      {
        name: 'search-results',
        path: '/',
        prepare,
        async run({ page, measure, origin }) {
          await expectPosts(page, 3);
          // This form is native HTML, not a stateful React input. Its submit navigates
          // to a new document; the report covers that document's client hydration.
          await page.locator('.header-search input[name="q"]').fill('needle');
          await measure('submit-search', async () => {
            await page.locator('.header-search input[type="submit"]').click();
            await page.waitForURL(`${origin}/search?q=needle`);
            await page.getByRole('heading', { name: 'search results', exact: true }).waitFor();
            assert.equal(await page.locator('form[role="search"] input[name="q"]').inputValue(), 'needle');
            await expectPosts(page, 1);
            await page.getByRole('link', { name: threadTitle, exact: true }).waitFor();
            await waitForHydration(page);
          }, documentHydrationBudget, { navigation: true });

          // Outside the measured search phase, exercise both server-rendered interfaces
          // on the same non-default URL and verify the preference survives a fresh request.
          for (const mode of ['Old school', 'Modern']) {
            await page.getByRole('button', { name: 'Settings', exact: true }).click();
            await page.getByRole('button', { name: mode, exact: true }).click();
            const shell = page.locator(mode === 'Modern' ? '.modern' : '.classic');
            await shell.waitFor();
            await page.reload();
            await shell.waitFor();
            assert.equal(page.url(), `${origin}/search?q=needle`);
            assert.equal(await page.getByLabel('Search the archive').inputValue(), 'needle');
            await expectPosts(page, 1);

            // The directory index and candidate routes have separate cached variants.
            for (const path of ['/communities/directories', '/communities/directories/news']) {
              const variant = mode === 'Modern' ? 'modern' : 'old';
              const direct = await page.request.get(origin + '/ui/' + variant + path, { maxRedirects: 0 });
              assert.equal(direct.status(), 308);
              assert.equal(new URL(direct.headers().location!, origin).pathname, path);
              const response = await page.request.get(origin + path);
              assert.equal(response.status(), 200);
              assert.ok((await response.text()).includes(mode === 'Modern' ? 'light modern' : 'light classic'));
            }
          }
          await page.goto(origin + '/c/missing-thread');
          await page.getByRole('heading', { name: 'page not found', exact: true }).waitFor();
          assert.equal(await page.locator('.page-heading').count(), 0);

          const missing = await page.request.get(origin + '/missing-archive-page');
          assert.equal(missing.status(), 404);
          assert.match(await missing.text(), /<footer\b/);
        },
      },
    ],
  }],
};

export default config;
