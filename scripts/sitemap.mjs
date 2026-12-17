/**
 * Write robots.txt and sitemap.xml at the site root (and into dist/ on export).
 * Only www URLs. Noindex pages are omitted. Called from the site build so a
 * newly published blog post is added to the sitemap automatically.
 */
import { writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
// keelwisetrading.com is its own site: its sitemap and robots.txt list its own
// https://www.keelwisetrading.com addresses. The page templates (src/seo.mjs)
// still write limesignalworks.com canonical tags; that is a separate fix.
export const SITE_ORIGIN = 'https://www.keelwisetrading.com';
const absoluteUrl = (p) => `${SITE_ORIGIN}${p.startsWith('/') ? p : `/${p}`}`;

export const ROBOTS_TEXT = `User-agent: *
Allow: /
Disallow: /keelwise-trading-demo/
Disallow: /keelwise-trading-demo-schwab/
Disallow: /blog/moderate/
Disallow: /harbor-now/_blog/
Disallow: /buy-keelwise-trading/thank-you/
Disallow: /indicators/thanks/
Disallow: /indicators/gift-thanks/
Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;

function isoDate(value) {
  if (!value) return undefined;
  const m = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : undefined;
}

export function sitemapXml(entries) {
  const rows = entries
    .map(({ loc, lastmod }) => {
      const url = absoluteUrl(loc);
      if (!url.startsWith(`${SITE_ORIGIN}/`) || url.includes('index.html')) {
        throw new Error(`sitemap entry is not a public www URL: ${loc}`);
      }
      const last = lastmod ? `\n    <lastmod>${isoDate(lastmod)}</lastmod>` : '';
      return `  <url>\n    <loc>${url}</loc>${last}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows}
</urlset>
`;
}

/** Public, indexable pages plus every blog post and Harbor Now edition. */
export async function collectSitemapEntries({ root, posts = [] }) {
  const staticPages = [
    '/',
    '/how-keelwise-trading-works/',
    '/indicators/',
    '/products/',
    '/tools-we-trust/',
    '/try-keelwise-trading/',
    '/help/',
    '/crew/',
    '/what-youll-need/',
    '/meet-the-kw-alerts/',
    '/harbor-crew/',
    '/guides/opening-your-account/',
    '/guides/forex-and-your-money/',
    '/advanced-strategies/',
    '/blog/',
    '/harbor-now/',
    '/privacy/',
    '/terms/',
  ];
  // 2026-12-13: /products/ carries the new installation section (#installation), so it
  // gets a fresh lastmod. Anchors do not go in sitemaps.
  const staticLastmod = { '/products/': '2026-12-13' };
  const entries = staticPages.map((loc) => ({ loc, lastmod: staticLastmod[loc] }));
  for (const p of posts) {
    if (!p.url || p.draft) continue;
    entries.push({ loc: p.url, lastmod: p.date });
  }
  const harborDir = path.join(root, 'data', 'harbor');
  const files = await readdir(harborDir);
  // Every built Harbor Now edition page counts too (e.g. the Dec 3, 2026 overnight
  // edition has a page but no data/midday/brief JSON), so no public edition is left out.
  const pagesDir = path.join(root, 'harbor-now');
  const pageDirs = (await readdir(pagesDir, { withFileTypes: true }))
    .filter((e) => e.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(e.name))
    .map((e) => e.name);
  const dates = [...new Set([
    ...files
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.(data|midday|brief)\.json$/.test(f))
      .map((f) => f.slice(0, 10)),
    ...pageDirs,
  ])].sort();
  for (const date of dates) {
    entries.push({ loc: `/harbor-now/${date}/`, lastmod: date });
  }
  return entries;
}

export async function writeRobotsAndSitemap(root, { posts = [] } = {}) {
  const entries = await collectSitemapEntries({ root, posts });
  const robotsPath = path.join(root, 'robots.txt');
  const sitemapPath = path.join(root, 'sitemap.xml');
  await writeFile(robotsPath, ROBOTS_TEXT, 'utf8');
  await writeFile(sitemapPath, sitemapXml(entries), 'utf8');
  return { robotsPath, sitemapPath, urls: entries.length };
}
