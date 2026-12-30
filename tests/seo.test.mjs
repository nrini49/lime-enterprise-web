/**
 * Canonical tags, Open Graph, JSON-LD, robots.txt, and sitemap.xml.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { SITE_ORIGIN, PAGE_ORIGIN, durationToIso } from '../src/seo.mjs';
import { ROBOTS_TEXT, SITE_ORIGIN as SITEMAP_ORIGIN } from '../scripts/sitemap.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');
const load = (rel) => cheerio.load(read(rel));
const blog = JSON.parse(read('data/blog.json'));

const INDEXABLE = [
  ['index.html', '/'],
  ['how-keelwise-trading-works/index.html', '/how-keelwise-trading-works/'],
  ['indicators/index.html', '/indicators/'],
  ['try-keelwise-trading/index.html', '/try-keelwise-trading/'],
  ['help/index.html', '/help/'],
  ['crew/index.html', '/crew/'],
  ['guides/opening-your-account/index.html', '/guides/opening-your-account/'],
  ['guides/forex-and-your-money/index.html', '/guides/forex-and-your-money/'],
  ['what-youll-need/index.html', '/what-youll-need/'],
  ['meet-the-kw-alerts/index.html', '/meet-the-kw-alerts/'],
  ['blog/index.html', '/blog/'],
  ['harbor-now/index.html', '/harbor-now/'],
  ['privacy/index.html', '/privacy/'],
  ['terms/index.html', '/terms/'],
];

const NOINDEX = [
  ['buy-keelwise-trading/thank-you/index.html', '/buy-keelwise-trading/thank-you/'],
  ['indicators/thanks/index.html', '/indicators/thanks/'],
  ['indicators/gift-thanks/index.html', '/indicators/gift-thanks/'],
  ['blog/moderate/index.html', '/blog/moderate/'],
  ['404.html', '/404.html'],
];

function assertHead($, file, pathUrl, { article = false } = {}) {
  const canonical = `${PAGE_ORIGIN}${pathUrl}`; // keelwisetrading.com pages name their own address
  assert.equal($('link[rel="canonical"]').attr('href'), canonical, `${file} canonical`);
  assert.equal($('meta[property="og:url"]').attr('content'), canonical, `${file} og:url`);
  assert.equal($('meta[property="og:site_name"]').attr('content'), 'LIME Signalworks');
  assert.equal($('meta[property="og:title"]').attr('content'), $('title').text());
  assert.equal($('meta[property="og:description"]').attr('content'), $('meta[name="description"]').attr('content'));
  assert.equal($('meta[property="og:type"]').attr('content'), article ? 'article' : 'website');
  assert.match($('meta[property="og:image"]').attr('content'), new RegExp(`^${SITE_ORIGIN}/assets/img/`));
  assert.equal($('meta[name="twitter:card"]').attr('content'), 'summary_large_image');
  assert.equal($('meta[name="twitter:image"]').attr('content'), $('meta[property="og:image"]').attr('content'));
  const ld = JSON.parse($('script[type="application/ld+json"]').text());
  const types = (ld['@graph'] || [ld]).map((n) => n['@type']);
  assert.ok(types.includes('Organization'), `${file} has Organization JSON-LD`);
  const org = (ld['@graph'] || [ld]).find((n) => n['@type'] === 'Organization');
  assert.equal(org.url, `${SITE_ORIGIN}/`);
  assert.equal(org.email, 'harbor@keelwisetrading.com');
  if (file.startsWith('harbor-now/')) {
    assert.equal(org.sameAs, undefined, `${file} omits sameAs; Harbor pages cannot carry the Facebook Page id`);
  } else {
    if (file === 'index.html') {
      // Home also names the LIME Signalworks site, linking the two LIME sites.
      assert.deepEqual(org.sameAs, ['https://www.facebook.com/profile.php?id=61596691006977', 'https://www.limesignalworks.com/']);
    } else {
      assert.deepEqual(org.sameAs, ['https://www.facebook.com/profile.php?id=61596691006977']);
    }
  }
  assert.doesNotMatch(JSON.stringify(ld), /"aggregateRating"|ratingValue/);
}

test('seo: every public page has a www canonical, Open Graph, Twitter tags, and Organization JSON-LD', () => {
  for (const [file, url] of INDEXABLE) {
    assertHead(load(file), file, url);
  }
  for (const [file, url] of NOINDEX) {
    assertHead(load(file), file, url);
  }
});

test('seo: blog posts are articles with BlogPosting and both VideoObjects', () => {
  const posts = blog.posts.filter((p) => p.page);
  assert.ok(posts.length >= 1);
  for (const p of posts) {
    const file = `blog/${p.id}/index.html`;
    const $ = load(file);
    assertHead($, file, p.url, { article: true });
    const ld = JSON.parse($('script[type="application/ld+json"]').text());
    const graph = ld['@graph'];
    const posting = graph.find((n) => n['@type'] === 'BlogPosting');
    assert.equal(posting.headline, p.seoTitle || p.title);
    assert.equal(posting.datePublished, p.date);
    assert.equal(posting.mainEntityOfPage, `${PAGE_ORIGIN}${p.url}`);
    const videos = graph.filter((n) => n['@type'] === 'VideoObject').map((n) => n.name);
    assert.deepEqual(videos, ['The Steady Hand', 'At the Helm']);
  }
});

test('seo: Rosie and indicator pages carry SoftwareApplication; Home includes the on-page $1 offer', () => {
  const home = JSON.parse(load('index.html')('script[type="application/ld+json"]').text());
  const rosie = home['@graph'].find((n) => n['@type'] === 'SoftwareApplication' && n.name === 'The Keelwise Trading server');
  assert.equal(rosie.operatingSystem, 'Windows');
  assert.equal(rosie.offers.price, '1.00');
  assert.match(rosie.offers.description, /\$183\.33/);

  const how = JSON.parse(load('how-keelwise-trading-works/index.html')('script[type="application/ld+json"]').text());
  const howApp = how['@graph'].find((n) => n['@type'] === 'SoftwareApplication');
  assert.equal(howApp.name, 'The Keelwise Trading server');
  assert.equal(howApp.offers, undefined);

  const ind = JSON.parse(load('indicators/index.html')('script[type="application/ld+json"]').text());
  const apps = ind['@graph'].filter((n) => n['@type'] === 'SoftwareApplication');
  assert.deepEqual(apps.map((a) => a.name), ['LIME Harbor Master (three scripts)', 'LIME Harbor Master (six scripts)']);
  const byName = Object.fromEntries(apps.map((a) => [a.name, a]));
  assert.deepEqual(byName['LIME Harbor Master (three scripts)'].offers.map((o) => o.price).sort(), ['559.00', '69.00']);
  assert.deepEqual(byName['LIME Harbor Master (six scripts)'].offers.map((o) => o.price).sort(), ['799.00', '99.00']);
});

test('seo: VideoObject appears where the videos are embedded, with self-hosted thumbnails', () => {
  assert.equal(durationToIso('15:11'), 'PT15M11S');
  assert.equal(durationToIso('15:17'), 'PT15M17S');
  const cases = [
    ['index.html', ['The Steady Hand', 'At the Helm']],
    ['how-keelwise-trading-works/index.html', ['At the Helm']],
    ['blog/index.html', ['The Steady Hand', 'At the Helm']],
  ];
  for (const [file, names] of cases) {
    const ld = JSON.parse(load(file)('script[type="application/ld+json"]').text());
    const videos = (ld['@graph'] || []).filter((n) => n['@type'] === 'VideoObject');
    assert.deepEqual(videos.map((n) => n.name), names, file);
    for (const v of videos) {
      assert.match(v.thumbnailUrl, new RegExp(`^${SITE_ORIGIN}/assets/img/video/`));
      assert.match(v.contentUrl, /^https:\/\/www\.youtube\.com\/watch\?v=/);
    }
  }
});

test('seo: robots.txt allows public pages, lists the sitemap, and the sitemap covers indexable URLs only', () => {
  assert.equal(read('robots.txt'), ROBOTS_TEXT);
  assert.match(read('robots.txt'), /Sitemap: https:\/\/www\.keelwisetrading.com\/sitemap.xml/);
  const xml = read('sitemap.xml');
  assert.doesNotMatch(xml, /business\.limesignalworks\.com/);
  assert.doesNotMatch(xml, /index\.html/);
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(new Set(locs).size === locs.length, 'no duplicate sitemap URLs');
  for (const url of [
    `${SITEMAP_ORIGIN}/`,
    `${SITEMAP_ORIGIN}/how-keelwise-trading-works/`,
    `${SITEMAP_ORIGIN}/indicators/`,
    `${SITEMAP_ORIGIN}/try-keelwise-trading/`,
    `${SITEMAP_ORIGIN}/help/`,
    `${SITEMAP_ORIGIN}/crew/`,
    `${SITEMAP_ORIGIN}/guides/opening-your-account/`,
    `${SITEMAP_ORIGIN}/guides/forex-and-your-money/`,
    `${SITEMAP_ORIGIN}/what-youll-need/`,
    `${SITEMAP_ORIGIN}/meet-the-kw-alerts/`,
    `${SITEMAP_ORIGIN}/blog/`,
    `${SITEMAP_ORIGIN}/harbor-now/`,
    `${SITEMAP_ORIGIN}/privacy/`,
    `${SITEMAP_ORIGIN}/terms/`,
  ]) {
    assert.ok(locs.includes(url), `sitemap missing ${url}`);
  }
  for (const p of blog.posts) {
    assert.ok(locs.includes(`${SITEMAP_ORIGIN}${p.url}`), `sitemap missing post ${p.id}`);
  }
  const harborDates = readdirSync(path.join(root, 'data/harbor'))
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.data\.json$/.test(f))
    .map((f) => f.slice(0, 10));
  assert.ok(harborDates.length > 0);
  for (const date of harborDates) {
    assert.ok(locs.includes(`${SITEMAP_ORIGIN}/harbor-now/${date}/`), `sitemap missing harbor ${date}`);
  }
  for (const banned of [
    '/buy-keelwise-trading/thank-you/',
    '/keelwise-trading-demo/',
    '/keelwise-trading-demo-schwab/',
    '/blog/moderate/',
    '/indicators/thanks/',
    '/indicators/gift-thanks/',
  ]) {
    assert.ok(!locs.some((u) => u.includes(banned)), `sitemap should omit ${banned}`);
  }
});

test('seo: the Indicators page lists the three live scripts and drops the old names', () => {
  const html = read('indicators/index.html');
  assert.match(html, /Our TradingView indicators/);
  assert.match(html, /KW Sniper™/);
  assert.match(html, /KW Exhaustion™ \+ KW Rubber Band™/);
  assert.match(html, /KW Notify™/);
  assert.doesNotMatch(html, /LIME Sniper/);
  assert.doesNotMatch(html, /LIME 4/);
  assert.doesNotMatch(html, /LIME 6 Notify/);
  assert.doesNotMatch(html, /StopWatcher/);
  assert.doesNotMatch(html, /Filter Stack/);
  assert.doesNotMatch(html, /Four TradingView/);
  assert.doesNotMatch(html, /five LIME Signalworks TradingView/);
  assert.doesNotMatch(html, /\bseven\b/i);
});

test('seo: video cards have descriptive alt text', () => {
  const $ = load('index.html');
  const alts = $('a.video-card img')
    .map((_, el) => $(el).attr('alt'))
    .get();
  assert.ok(alts.length >= 2);
  assert.ok(alts.some((a) => a.startsWith('The Steady Hand:')));
  assert.ok(alts.some((a) => a.startsWith('At the Helm:')));
  for (const alt of alts) {
    assert.match(alt, /a LIME Signalworks video \(opens on YouTube\)$/);
  }
});

test('seo: the Search Console verification file is at the site root and is unchanged', () => {
  const file = 'google51a6ef7a736f12ff.html';
  assert.ok(existsSync(path.join(root, file)), 'verification file must stay at the public root');
  assert.equal(read(file).trim(), 'google-site-verification: google51a6ef7a736f12ff.html');
  const ship = read('scripts/export-static.mjs');
  assert.match(ship, /google51a6ef7a736f12ff\.html/, 'every GoDaddy zip must include the verification file');
});

test('seo: every VideoObject has an ISO 8601 uploadDate with a timezone (Search Console 2026-12-11)', () => {
  const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/;
  let count = 0;
  for (const file of readdirSync('.', { recursive: true }).filter((f) => String(f).endsWith('.html') && !String(f).startsWith('node_modules'))) {
    const html = read(String(file));
    for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
      const walk = (o) => {
        if (Array.isArray(o)) return o.forEach(walk);
        if (!o || typeof o !== 'object') return;
        if (o['@type'] === 'VideoObject') {
          count += 1;
          assert.match(o.uploadDate || '', iso, `${file}: ${o.name} uploadDate`);
          for (const k of ['name', 'description', 'thumbnailUrl']) assert.ok(o[k], `${file}: ${o.name} missing ${k}`);
          assert.ok(o.contentUrl || o.embedUrl, `${file}: ${o.name} missing contentUrl/embedUrl`);
        }
        Object.values(o).forEach(walk);
      };
      walk(JSON.parse(m[1]));
    }
  }
  assert.ok(count >= 30, `expected VideoObjects, found ${count}`);
});

test('seo: every sitemap URL\'s page has exactly one canonical naming that same https www address', () => {
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 1, 'sitemap lists pages');
  for (const loc of locs) {
    assert.ok(loc.startsWith(`${PAGE_ORIGIN}/`), `${loc} is on ${PAGE_ORIGIN}`);
    const p = loc.slice(PAGE_ORIGIN.length);
    const file = p.endsWith('/') ? `${p.slice(1)}index.html` : p.slice(1);
    assert.ok(existsSync(path.join(root, file)), `${loc} has a built page (${file})`);
    const links = load(file)('link[rel="canonical"]');
    assert.equal(links.length, 1, `${file} has exactly one canonical`);
    assert.equal(links.attr('href'), loc, `${file} canonical matches its sitemap URL`);
  }
});
