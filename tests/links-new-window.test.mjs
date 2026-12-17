/**
 * New window (2026-11-01): every link that leaves the current page opens in a new window,
 * so focus is not lost and both windows stay open for reference. Scans every built and
 * static HTML page in the repo (run after `npm run build`). Same-page anchors (#...),
 * mailto: and tel: links are exempt.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', '.git', 'tests', 'src', 'data', 'scripts', 'dist']);

function htmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...htmlFiles(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

// 2026-11-22 (owner default): links between the site's own pages (Home, How Rosie Works,
// Harbor Now and its dated editions, Indicators, Blog and its daily post pages, Crew, plus the footer Privacy and Terms pages) stay in the same window too.
const EXEMPT = /^(#|mailto:|tel:|\/(how-keelwise-trading-works\/|indicators\/|products\/|tools-we-trust\/|harbor-now\/(\d{4}-\d\d-\d\d\/)?|blog\/([a-z0-9]+(?:-[a-z0-9]+)*\/)?|privacy\/|terms\/|try-keelwise-trading\/|help\/|crew\/|what-youll-need\/|meet-the-kw-alerts\/|harbor-crew\/|guides\/(opening-your-account|forex-and-your-money)\/|advanced-strategies\/)?(\?[^#]*)?(#[\w-]*)?$)/i;
const files = htmlFiles(root);

test('links: the scan covers the home page, Harbor Now and the demo', () => {
  const rel = files.map((f) => path.relative(root, f));
  for (const page of ['index.html', 'harbor-now/index.html', 'keelwise-trading-demo/index.html', 'keelwise-trading-demo-schwab/index.html']) {
    assert.ok(rel.includes(page), `${page} is scanned`);
  }
  assert.ok(rel.filter((r) => r.startsWith('harbor-now/')).length > 1, 'Harbor Now editions are scanned');
});

test('links: every link that leaves the page opens in a new window with noopener', () => {
  const missing = [];
  let checked = 0;
  for (const file of files) {
    const $ = cheerio.load(readFileSync(file, 'utf8'));
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href').trim();
      if (EXEMPT.test(href)) return;
      checked += 1;
      const target = $(el).attr('target');
      const rel = ($(el).attr('rel') || '').split(/\s+/);
      if (target !== '_blank' || !rel.includes('noopener')) {
        missing.push(`${path.relative(root, file)}: ${href}`);
      }
    });
  }
  assert.ok(checked > 0, 'some page-leaving links were checked');
  assert.deepEqual(missing, [], `links without target="_blank" rel="noopener":\n${missing.join('\n')}`);
});

test('links: same-page anchors, mailto: and tel: stay in the same window', () => {
  for (const file of files) {
    const $ = cheerio.load(readFileSync(file, 'utf8'));
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href').trim();
      if (!EXEMPT.test(href)) return;
      assert.equal($(el).attr('target'), undefined, `${path.relative(root, file)}: ${href} keeps the same window`);
    });
  }
});
