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
  assert.equal($('h1').text(), 'Everything we make now lives at Keelwise Trading.');
  const cta = $('[data-landing-cta]');
  assert.equal(cta.length, 1);
  assert.equal(cta.attr('href'), `${KW}/`);
  assert.equal(cta.text(), 'Visit Keelwise Trading');
  assert.ok($('.landing__more a').length <= 3);
  $('.landing__more a').each((_, a) => assert.ok($(a).attr('href').startsWith(`${KW}/`)));
  assert.match($('.foot').text(), /Keelwise Trading is a subsidiary of LIME Signalworks LLC\./);
  assert.equal($('[data-contact]').attr('href'), 'mailto:contact@limesignalworks.com');
  const legal = $('.foot__legal a').map((_, a) => $(a).attr('href')).get();
  assert.deepEqual(legal, [`${KW}/privacy/`, `${KW}/terms/`]);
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
    assert.match(rule, /https:\/\/www\.keelwisetrading\.com\//, rule);
    assert.doesNotMatch(rule, /limesignalworks/i, rule);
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

test('package: export writes the landing page and does not ship download/, harbor-now/ or old pages', async () => {
  const out = await mkdtemp(path.join(os.tmpdir(), 'landing-export-'));
  try {
    const res = spawnSync(process.execPath, [path.join(root, 'scripts', 'export-landing.mjs'), out], { encoding: 'utf8' });
    assert.equal(res.status, 0, res.stderr);
    for (const f of ['index.html', '404.html', 'robots.txt', 'sitemap.xml', '.htaccess', 'google51a6ef7a736f12ff.html', 'assets/css/site.css', 'contact-api/index.php', 'comments-api/index.php']) {
      await access(path.join(out, f));
    }
    for (const gone of ['download', 'downloads', 'harbor-now', 'keelwise', 'blog', 'how-keelwise-trading-works', 'privacy', 'terms', 'indicators']) {
      await assert.rejects(access(path.join(out, gone)), gone);
    }
    assert.equal(await readFile(path.join(out, 'index.html'), 'utf8'), landingHtml());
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

