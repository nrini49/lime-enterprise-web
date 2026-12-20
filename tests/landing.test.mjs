// The limesignalworks.com landing package (Keelwise Trading is the main site).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'cheerio';
import { landingHtml, landingNotFoundHtml, LANDING_COPY, LANDING_SITEMAP, LANDING_ROBOTS } from '../src/landing.mjs';
import { mergeRedirects, landingRule, landingHtaccessText, KEEP_PATHS } from '../scripts/htaccess-landing.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = async (f) => JSON.parse(await readFile(path.join(root, f), 'utf8'));
const KW = 'https://www.keelwisetrading.com';

test('landing page: one headline, one big button to Keelwise, at most three small links', () => {
  const $ = load(landingHtml());
  assert.equal($('h1').length, 1);
  assert.equal($('h1').text(), 'Institutional-Grade Market Awareness Without Adding Headcount.');
  assert.equal($('[data-corporate-points] article').length, 4);
  assert.equal($('[data-corporate-cta]').length, 1);
  const cta = $('[data-landing-cta]');
  assert.equal(cta.length, 1);
  assert.equal(cta.attr('href'), `${KW}/`);
  assert.equal(cta.text(), 'Visit Keelwise Trading');
  assert.equal($('[data-landing-education]').text(), 'LIME Signalworks is an education service. Everything we make is shared for learning and education.');
  assert.equal($('[data-landing-belief]').text(), 'Our belief: people who study and apply these principles with care come to understand trading.');
  assert.ok($('.landing__more a').length <= 3);
  $('.landing__more a').each((_, a) => assert.ok($(a).attr('href').startsWith(`${KW}/`)));
  assert.match($('.foot').text(), /Keelwise Trading is a subsidiary of LIME Signalworks LLC\./);
  assert.equal($('[data-contact]').attr('href'), 'mailto:harbor@keelwisetrading.com');
  const legal = $('.foot__legal a').map((_, a) => $(a).attr('href')).get();
  assert.deepEqual(legal, ['/privacy/', '/terms/']);
  assert.equal($('link[rel=canonical]').attr('href'), 'https://www.limesignalworks.com/');
  assert.match($('meta[name=viewport]').attr('content'), /width=device-width/);
});

test('landing and 404 copy follow the wording rules', () => {
  for (const html of [landingHtml(), landingNotFoundHtml()]) {
    const $ = load(html);
    $('script, style').remove();
    const text = $('body').text() + ' ' + $('title').text() + ' ' + $('meta[name=description]').attr('content');
    for (const bad of [/\bIB\b/, /Interactive Brokers/i, /vercel/i, /redis/i, /upstash/i, /chrome remote desktop/i, /Tastytrade/, /\blate\b/i, /not ready/i, /moved because/i, /sorry/i, /guarantee/i, /\bNoal\b/]) {
      assert.doesNotMatch(text, bad, String(bad));
    }
  }
  assert.ok(LANDING_COPY.links.length <= 3);
});

test('only the landing page is in the sitemap, and robots points at it', () => {
  assert.equal((LANDING_SITEMAP.match(/<loc>/g) || []).length, 1);
  assert.match(LANDING_SITEMAP, /<loc>https:\/\/www\.limesignalworks\.com\/<\/loc>/);
  assert.match(LANDING_ROBOTS, /Sitemap: https:\/\/www\.limesignalworks\.com\/sitemap\.xml/);
  assert.match(LANDING_ROBOTS, /Allow: \//);
});

test('redirects: every destination is on Keelwise, none overlaps a kept path, no duplicates', async () => {
  const merged = mergeRedirects(await json('scripts/landing-redirects.json'), await json('scripts/redirects.json'));
  const sources = new Set();
  for (const r of merged.redirects) {
    const rule = landingRule(r, merged.origin);
    if (r.sameHost) {
      // Old legal addresses go to the LIME legal page on this host.
      assert.ok(['/privacy/', '/terms/'].includes(r.destination), rule);
      assert.doesNotMatch(rule, /keelwisetrading/i, rule);
    } else {
      assert.match(rule, /https:\/\/www\.keelwisetrading\.com\//, rule);
      assert.doesNotMatch(rule, /limesignalworks/i, rule);
    }
    const key = r.source.replace(/\/$/, '');
    assert.ok(!sources.has(key), `duplicate source ${r.source}`);
    sources.add(key);
    const first = '/' + key.replace(/^\//, '').split('/')[0];
    for (const keep of KEEP_PATHS) {
      if (keep === '/') continue;
      const k = '/' + keep.replace(/^\//, '').split('/')[0];
      const exact = keep.endsWith('/') ? r.source.startsWith(keep) || r.source === keep.slice(0, -1) : r.source === keep;
      // harbor-now/_download is kept even though harbor-now/* is redirected: it is matched first.
      if (keep === '/harbor-now/_download/') continue;
      assert.ok(!exact && first !== k, `redirect ${r.source} overlaps kept path ${keep}`);
    }
  }
});

test('htaccess: keep rules sit above the host guard and the redirects, and the download rewrite stays', async () => {
  const merged = mergeRedirects(await json('scripts/landing-redirects.json'), await json('scripts/redirects.json'));
  const t = landingHtaccessText(merged);
  const iDownload = t.indexOf('RewriteRule ^download/(Rosie-Update');
  const iKeep = t.indexOf('RewriteRule ^(download|downloads|harbor-now/_download|contact-api');
  const iGuardCond = t.indexOf('RewriteCond %{HTTP_HOST} !limesignalworks\\.com$ [NC]');
  const iGuardRule = t.indexOf('RewriteRule ^ - [L]');
  const iKeelwiseFolder = t.indexOf('RewriteRule ^keelwise(?:/(.*))?$ https://www.keelwisetrading.com/$1 [R=301,L]');
  const iFirstRedirect = t.indexOf('RewriteRule ^blog/rosie-risk-modes');
  assert.ok(iDownload > 0 && iDownload < iKeep, 'download rewrite then keep list');
  assert.ok(iKeep < iGuardCond && iGuardCond < iGuardRule && iGuardRule < iKeelwiseFolder && iKeelwiseFolder < iFirstRedirect, 'guard then /keelwise/ then page redirects');
  assert.match(t, /google51a6ef7a736f12ff/);
  assert.match(t, /\\.well-known/);
  assert.match(t, /ErrorDocument 404 \/404.html/);
  assert.match(t, /\^\(download\|downloads\|harbor-now\/_download/);
  assert.doesNotMatch(t, /<If[\s"(]/); // no <If> blocks (Gump: they can behave oddly in .htaccess)
  assert.doesNotMatch(t, /^\s*Redirect(?:Match)?\s/m); // redirects are all mod_rewrite, so the host guard covers them
});

// 2026-12-11: the landing .htaccess uploaded at 8:31 AM had no keelwisetrading.com host block,
// so www.keelwisetrading.com served the LIME files. The host block must come first.
test('htaccess: keelwisetrading.com is routed into /keelwise/ before every other rule, and the 404 page is wired', async () => {
  const merged = mergeRedirects(await json('scripts/landing-redirects.json'), await json('scripts/redirects.json'));
  const t = landingHtaccessText(merged);
  const lines = t.split('\n');
  // DirectoryIndex, Options -Indexes and ErrorDocument 404 /404.html come before <IfModule>.
  const iIf = lines.indexOf('<IfModule mod_rewrite.c>');
  for (const d of ['DirectoryIndex index.html', 'Options -Indexes', 'ErrorDocument 404 /404.html']) {
    const i = lines.indexOf(d);
    assert.ok(i >= 0 && i < iIf, `${d} present and above <IfModule>`);
  }
  const block = [
    '  RewriteCond %{HTTP_HOST} ^(www\\.)?keelwisetrading\\.com$ [NC]',
    '  RewriteCond %{REQUEST_URI} !^/keelwise/',
    '  RewriteCond %{REQUEST_URI} !^/harbor-now/_download/',
    String.raw`  RewriteRule ^(.*)$ /keelwise/$1 [L]`,
  ];
  const iEngine = lines.indexOf('  RewriteEngine On');
  assert.ok(iEngine > iIf, 'RewriteEngine On');
  // Right after RewriteEngine On, skipping blank lines and comments.
  const after = lines.slice(iEngine + 1).filter((l) => l.trim() !== '' && !l.trim().startsWith('#'));
  // Canonical keelwisetrading.com redirects come first, on the original address, so the apex,
  // http and missing-slash cases never reach the /keelwise/ folder's own redirects.
  const canon = [
    '  RewriteCond %{HTTP_HOST} ^keelwisetrading\\.com$ [NC]',
    '  RewriteRule ^ https://www.keelwisetrading.com%{REQUEST_URI} [R=308,L]',
    '  RewriteCond %{HTTPS} !=on',
    '  RewriteCond %{HTTP_HOST} ^www\\.keelwisetrading\\.com$ [NC]',
    '  RewriteRule ^ https://www.keelwisetrading.com%{REQUEST_URI} [R=301,L]',
    '  RewriteCond %{HTTP_HOST} ^(www\\.)?keelwisetrading\\.com$ [NC]',
    '  RewriteCond %{REQUEST_URI} !^/keelwise(/|$)',
    '  RewriteCond %{REQUEST_URI} !^/harbor-now/_download/',
    '  RewriteCond %{DOCUMENT_ROOT}/keelwise/$1 -d',
    '  RewriteRule ^(.+[^/])$ https://www.keelwisetrading.com/$1/ [R=301,L]',
  ];
  canon.forEach((line, k) => assert.equal(after[k], line, `canonical redirect line ${k + 1} right after RewriteEngine On`));
  block.forEach((line, k) => assert.equal(after[canon.length + k], line, `host block line ${k + 1} right after the canonical redirects`));
  const iHost = t.indexOf('RewriteRule ^(.*)\\$ /keelwise/$1 [L]');
  const firstRule = t.match(/^\s*RewriteRule .*$/m);
  assert.equal(firstRule[0].trim(), 'RewriteRule ^ https://www.keelwisetrading.com%{REQUEST_URI} [R=308,L]', 'the keelwisetrading.com apex redirect is the first RewriteRule');
  const rules = lines.filter((l) => /^\s*RewriteRule /.test(l)).map((l) => l.trim());
  assert.equal(rules[3], 'RewriteRule ^(.*)$ /keelwise/$1 [L]', 'the host block rule comes right after the three canonical redirects');
  // Rules above the host guard that could match a keelwisetrading.com request carry a host condition.
  const iGuard = t.indexOf('RewriteCond %{HTTP_HOST} !limesignalworks\\.com$ [NC]');
  const lime = 'RewriteCond %{HTTP_HOST} limesignalworks\\.com$ [NC]';
  for (const rule of ['RewriteRule ^download/(Rosie-Update', 'RewriteRule ^(.*)index\\.html$ /$1 [R=301,L]']) {
    const i = t.indexOf(rule);
    assert.ok(i > iHost && i < iGuard, rule);
    const stmt = t.slice(t.lastIndexOf('\n\n', i), i);
    assert.ok(stmt.includes(lime), `${rule} guarded by a limesignalworks.com host condition`);
  }
});

test('package: export writes the landing page and does not ship download/, harbor-now/ or old pages', async () => {
  const out = await mkdtemp(path.join(os.tmpdir(), 'landing-export-'));
  try {
    const res = spawnSync(process.execPath, [path.join(root, 'scripts', 'export-landing.mjs'), out], { encoding: 'utf8' });
    assert.equal(res.status, 0, res.stderr);
    for (const f of ['index.html', '404.html', 'robots.txt', 'sitemap.xml', '.htaccess', 'google51a6ef7a736f12ff.html', 'assets/css/site.css', 'contact-api/index.php', 'comments-api/index.php']) {
      await access(path.join(out, f));
    }
    for (const gone of ['download', 'downloads', 'harbor-now', 'keelwise', 'blog', 'how-keelwise-trading-works', 'indicators']) {
      await assert.rejects(access(path.join(out, gone)), gone);
    }
    assert.equal(await readFile(path.join(out, 'index.html'), 'utf8'), landingHtml());
    // The LIME legal pages ship, so the keep rules have something to serve.
    for (const f of ['privacy/index.html', 'terms/index.html']) {
      assert.equal(await readFile(path.join(out, f), 'utf8'), await readFile(path.join(root, f), 'utf8'), f);
    }
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});

// Noal, 2026-12-07 8:25 AM: in the header, right justified, a link to the KW site saying "Join Keelwise Trading Today!!" (linked).
test('landing page: the header carries the right-justified "Join Keelwise Trading Today!!" link, styled like the other LIME pages', () => {
  const $ = load(landingHtml());
  const header = $('header[data-landing-header]');
  assert.equal(header.length, 1);
  assert.ok($('body').children().toArray().findIndex((el) => el === header[0]) < $('body').children().toArray().findIndex((el) => el === $('main')[0]), 'the header comes before the page body');
  const join = header.find('a[data-landing-join]');
  assert.equal(join.length, 1);
  assert.equal(join.text(), 'Join Keelwise Trading Today!!');
  assert.equal(join.attr('href'), `${KW}/`);
  assert.equal(join.attr('target'), '_blank');
  assert.match(join.attr('rel') || '', /noopener/);
  assert.ok(join.hasClass('masthead__join'), 'same class (and so the same look) as the header link on the other pages');
  assert.match(landingHtml(), /\.landing__header \{ display: flex; justify-content: flex-end;/);
});


// Noal, 2026-12-11 2:53 AM: a picture of the server, the two video links (At the Helm and The Steady Hand) and the attitude gauges on the LIME homepage, "so people have something tangible to relate to".
test('landing page: server picture, the two video links and the attitude gauges sit below the Keelwise pointer', async () => {
  const $ = load(landingHtml());
  const show = $('section[data-landing-show]');
  assert.equal(show.length, 1);
  assert.ok($('[data-landing-cta]').index('*') >= 0 && $('[data-landing-cta]').attr('href') === `${KW}/`, 'the Keelwise pointer stays');
  const kids = $('main').children().toArray();
  assert.ok(kids.indexOf(show[0]) > kids.indexOf($('.landing__card')[0]), 'the new section comes after the pointer');
  const server = show.find('[data-landing-server] img');
  assert.equal(server.length, 1);
  const gauges = show.find('[data-landing-gauges] img');
  assert.equal(gauges.length, 1);
  for (const img of [server, gauges]) {
    assert.ok((img.attr('alt') || '').length > 20, 'pictures have real alt text');
    await access(path.join(root, img.attr('src')));
  }
  const vids = show.find('[data-landing-videos] a.video-card');
  assert.deepEqual(vids.map((_, a) => $(a).attr('href')).get(), ['https://www.youtube.com/watch?v=pBUAwrPCVLQ', 'https://www.youtube.com/watch?v=_HA6R6b4I7w']);
  assert.deepEqual(vids.map((_, a) => $(a).find('.video-card__title').clone().children().remove().end().text()).get(), ['At the Helm', 'The Steady Hand'], 'At the Helm first, The Steady Hand second');
  vids.each((_, a) => {
    assert.equal($(a).attr('target'), '_blank');
    assert.match($(a).attr('rel') || '', /noopener/);
  });
  for (const img of vids.find('img').toArray()) await access(path.join(root, $(img).attr('src')));
  const ids = (await json('data/homepage.json')).canonical.videos.library.filter((v) => v.pages.includes('home')).map((v) => v.youtubeId);
  assert.deepEqual(vids.map((_, a) => $(a).attr('data-video')).get().sort(), [...ids].sort(), 'the links are the library links');
});

test('landing page: the new section follows the wording rules', () => {
  const $ = load(landingHtml());
  const show = $('section[data-landing-show]');
  const text = show.text() + ' ' + show.find('img').map((_, i) => $(i).attr('alt')).get().join(' ');
  for (const bad of [/rosie/i, /\bIB\b/, /Interactive/i, /\bpaper\b/i, /advice|advis/i, /guarantee/i, /\bshe\b|\bher\b/i, /Tastytrade/]) assert.doesNotMatch(text, bad);
  assert.match(text, /has no capability to withdraw, transfer or send your money anywhere/);
  assert.doesNotMatch(show.html(), /rosie/i);
  assert.equal(show.find('ul[data-landing-facts] li').length, 3, 'a three-item list needs no extra spacing');
});

// Gump review of PR #239: the landing section's At the Helm card uses a clean thumbnail with no "paper" text; other pages keep the shared thumbnail.
test('landing page: At the Helm uses the clean landing thumbnail', async () => {
  const $ = load(landingHtml());
  assert.equal($('[data-landing-videos] a[data-video="pBUAwrPCVLQ"] img').attr('src'), '/assets/img/home/at-the-helm-thumb.jpg');
  assert.equal($('[data-landing-videos] a[data-video="_HA6R6b4I7w"] img').attr('src'), '/assets/img/video/_HA6R6b4I7w.jpg');
  await access(path.join(root, 'assets/img/home/at-the-helm-thumb.jpg'));
});

// Noal, 2026-12-03: limesignalworks.com shrinks to a landing page and old LIME pages redirect to
// their Keelwise twins, but the LIME legal pages stay on LIME.
test('legal pages stay on LIME: /privacy/ and /terms/ are kept, not redirected, and old legal addresses land on LIME', async () => {
  const landing = await json('scripts/landing-redirects.json');
  assert.deepEqual(landing.keepLegal, ['/privacy/', '/terms/']);
  for (const keep of ['/privacy/', '/terms/']) assert.ok(KEEP_PATHS.includes(keep), keep);
  const merged = mergeRedirects(landing, await json('scripts/redirects.json'));
  for (const r of merged.redirects) {
    assert.ok(!/^\/(privacy|terms)(\/|$)/.test(r.source), `legal page redirected: ${r.source}`);
  }
  const alias = Object.fromEntries(merged.redirects.filter((r) => r.sameHost).map((r) => [r.source, r.destination]));
  assert.deepEqual(alias, { '/privacy-policy': '/privacy/', '/terms-of-use': '/terms/' });
  const t = landingHtaccessText(merged);
  const iKeep = t.indexOf('RewriteRule ^(download|downloads|harbor-now/_download|contact-api|comments-api|assets|privacy|terms|');
  const iGuard = t.indexOf('RewriteCond %{HTTP_HOST} !limesignalworks\\.com$ [NC]');
  assert.ok(iKeep > 0 && iKeep < iGuard, 'the legal keep rule sits above the host guard and the redirects');
  assert.match(t, /RewriteRule \^privacy-policy\/\?\$ \/privacy\/ \[R=301,L\]/);
  assert.match(t, /RewriteRule \^terms-of-use\/\?\$ \/terms\/ \[R=301,L\]/);
  assert.doesNotMatch(t, /RewriteRule \^privacy\(\?:/);
  assert.doesNotMatch(t, /RewriteRule \^terms\(\?:/);
  // Pages that are meant to go to Keelwise still do.
  assert.match(t, /RewriteRule \^blog\(\?:\/\(\.\*\)\)\?\$ https:\/\/www\.keelwisetrading\.com\/blog\/\$1/);
  assert.match(t, /RewriteRule \^indicators\(\?:\/\(\.\*\)\)\?\$ https:\/\/www\.keelwisetrading\.com\/indicators\/\$1/);
});
