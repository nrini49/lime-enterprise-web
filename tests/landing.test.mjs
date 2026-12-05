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

test('landing page: one headline, eleven hover panels, one big button to Keelwise, small footer links', () => {
  const $ = load(landingHtml());
  assert.equal($('h1').length, 1);
  assert.equal($('h1').text(), 'Trade the markets all day, without watching the screen.');
  assert.equal($('.lpanel').length, 11);
  $('.lpanel').each((_, el) => {
    assert.equal($(el).find('h2').length, 1);
    const nImg = $(el).find('h2').text() === 'Indicators' ? 2 : 1;
    assert.equal($(el).find('img').length, nImg);
    $(el).find('img').each((__, img) => {
      assert.ok($(img).attr('alt'));
    });
    const href = $(el).find('a.lpanel__link').attr('href');
    assert.ok(href.startsWith(`${KW}/`), href);
    assert.equal($(el).find('a.lpanel__link').attr('target'), '_blank');
    assert.match($(el).find('a.lpanel__link').attr('rel'), /noopener/);
  });
  assert.equal($('.lp-hero video[data-hero-video]').length, 1);
  assert.equal($('[data-bottom-line]').text(), 'A computer, an account, and a simple step-by-step setup. Then turn Rosie on and get on with your day.');
  const cta = $('[data-landing-cta]');
  assert.equal(cta.length, 1);
  assert.equal(cta.attr('href'), `${KW}/`);
  assert.equal(cta.text(), 'Visit Keelwise Trading');
  assert.equal(cta.attr('target'), '_blank');
  assert.match(cta.attr('rel'), /noopener/);
  assert.equal($('.lpanel:nth-child(5) a.lpanel__link').attr('href'), `${KW}/rosie-demo/`);
  const money = $('.lpanel:nth-child(1)');
  assert.equal(money.find('h2').text(), 'Your money stays yours');
  assert.equal(money.find('.lpanel__text').text(), "Rosie trades for you. She can't move your money.");
  assert.deepEqual(money.find('.lpanel__list li').map((_, li) => $(li).text()).get(), [
    'Your money stays in your own Schwab, tastytrade or OANDA account, in your name.',
    'Rosie can only buy and sell. She has no capability to withdraw, transfer or send your money anywhere.',
    'We never hold your money or see your password. You sign in on your broker\'s own page.',
    'Every stock Rosie buys gets a safety net, kept by your own broker, that sells if the price drops too far.',
    'If your daily loss limit is reached, Rosie takes a break from buying until tomorrow.',
    "One click on STOP ALL, and she stops. You're always in charge.",
    "We'll never ask for your password, or ask you to send money from your account. Anyone who does isn't us.",
  ]);
  assert.equal(money.find('a.lpanel__link').attr('href'), `${KW}/how-rosie-works/`);
  assert.equal(money.find('a.lpanel__link').text(), 'See how Rosie works');
  assert.equal(money.find('a.lpanel__link').attr('target'), '_blank');
  assert.match(money.find('img').attr('src'), /rosie-harbor/);
  assert.match($('.lpanel:nth-child(2) img').attr('src'), /team-at-workstation/);
  assert.match($('.lp-bottom__art img').attr('src'), /lime-hammer-space/);
  const page = landingHtml();
  assert.doesNotMatch(page, /perplexity/i);

  assert.ok(money.find('ul').hasClass('lpanel__list--groups'));
  assert.equal($('.lpanel:nth-child(4) h2').text(), 'Risk modes');
  assert.equal($('.lpanel:nth-child(4) .lpanel__text').text(), 'Conservative, Normal or Aggressive. You pick the pace.');
  assert.equal($('.lpanel:nth-child(10) .lpanel__text').text(), 'Plain-word reading for every step, from opening your account to setting your safety nets.');
  assert.equal($('.lpanel:nth-child(3) .lpanel__text').text(), "Everything in one calm view: one-touch power, a safety net on every stock she buys, and one button to sell the stocks on Rosie's list, whenever you like.");
  assert.equal($('.lpanel:nth-child(6) .lpanel__text').text(), "KW Color Weather™ shows the market’s mood at a glance, and KW Sniper™ points out the moment it's time to act.");
  assert.equal($('.lpanel:nth-child(11) .lpanel__list li').eq(2).text(), 'Tailscale, a private and secure line, keeps your Rosie safe.');

  const demo = $('.lpanel:nth-child(5)');
  assert.equal(demo.find('h2').text(), 'Try the demo');
  assert.deepEqual(demo.find('.lpanel__list li').map((_, li) => $(li).text()).get(), [
    'Keep your Schwab account just as it is. Try Rosie in practice mode first, risk-free.',
    'Curious about world currencies (forex)? Try it on a free OANDA practice account. You approve each practice trade, and every one carries a safety net kept at OANDA.',
  ]);
  const pics = [
    'rosie-harbor', 'team-at-workstation', 'trading-desk-spotlight', 'night-drive',
    'couple-with-tablet', 'rosie-flowers', 'lighthouse-green-beam', 'harbor-fair-and-storm',
    'crew-at-screens', 'breakfast-table', 'family-around-laptop',
  ];
  pics.forEach((stem, i) => {
    assert.match($('.lpanel').eq(i).find('img').first().attr('src'), new RegExp(stem));
  });
  const indicators = $('.lpanel:nth-child(6)');
  assert.equal(indicators.find('h2').text(), 'Indicators');
  const indSrcs = indicators.find('img').map((_, img) => $(img).attr('src')).get();
  assert.match(indSrcs[0], /rosie-flowers/);
  assert.match(indSrcs[1], /crystal-lime-hammer/);
  assert.equal(indicators.find('img').first().attr('alt'), 'A woman with a long braid, in a teal dress, sits calmly in a sunlit flower garden, seen from behind.');
  assert.equal(indicators.find('figcaption').text(), 'Rosie stays calm and reads the market’s weather.');
  assert.doesNotMatch(page, /hammer-cockpit-pilot|Trading world currencies/);
  assert.doesNotMatch(page, /rosie-meditating/);
  assert.equal(money.find('img').first().attr('alt'), 'A smiling woman with strawberry-blonde hair, hazel-green eyes and red lips stands in front of a harbor at sunrise.');
  assert.doesNotMatch(page, /rosie-eyes/);
  const support = $('.lpanel:nth-child(11)');
  assert.equal(support.find('h2').text(), 'Your support crew');
  assert.equal(support.find('.lpanel__text').text(), "You're never on your own, any day of the week.");
  const lines = support.find('.lpanel__list li').map((_, li) => $(li).text()).get();
  assert.deepEqual(lines, [
    'Reach our crew any day of the week, right from Grok Bot, or email harborcrew@limesignalworks.com.',
    'Our watch desk keeps an eye on every Rosie, every trading day.',
    'Tailscale, a private and secure line, keeps your Rosie safe.',
    "Fresh improvements every month, perfected and installed for you.",
  ]);
  assert.equal(support.find('a[href="mailto:harborcrew@limesignalworks.com"]').text(), 'harborcrew@limesignalworks.com');
  assert.equal(support.find('a.lpanel__link').attr('href'), `${KW}/harbor-crew/`);
  assert.equal(support.find('a.lpanel__link').text(), 'See your crew');
  assert.equal(support.find('a.lpanel__link').attr('target'), '_blank');
  assert.match($('.foot').text(), /Keelwise Trading is a subsidiary of LIME Signalworks LLC\./);
  assert.equal($('[data-contact]').attr('href'), 'mailto:contact@limesignalworks.com');
  const legal = $('.foot__legal a').map((_, a) => $(a).attr('href')).get();
  assert.deepEqual(legal, [`${KW}/help/`, `${KW}/privacy/`, `${KW}/terms/`]);
  assert.equal($('link[rel=canonical]').attr('href'), 'https://www.limesignalworks.com/');
  assert.match($('meta[name=viewport]').attr('content'), /width=device-width/);
  // No carets or arrow icons in the panels.
  assert.equal($('.lpanel svg').length, 0);
  assert.doesNotMatch($('.lpanel').text(), /[\u2190-\u21ff\u25b6\u25bc\u2304\u203a\u00bb]/);
});

test('landing and 404 copy follow the wording rules', () => {
  for (const html of [landingHtml(), landingNotFoundHtml()]) {
    const $ = load(html);
    $('script, style').remove();
    const text = $('body').text() + ' ' + $('title').text() + ' ' + $('meta[name=description]').attr('content');
    for (const bad of [/\bIB\b/, /Interactive Brokers/i, /vercel/i, /redis/i, /upstash/i, /chrome remote desktop/i, /Tastytrade/, /cartel/i, /discord/i, /rechtman/i, /coming soon/i, /on its way/i, /not available yet/i, /\bpaper\b/i, /\bstale\b/i, /\blate\b/i, /not ready/i, /moved because/i, /sorry/i, /guarantee/i, /\bNoal\b/, /perplexity/i]) {
      assert.doesNotMatch(text, bad, String(bad));
    }
  }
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
    for (const gone of ['download', 'downloads', 'harbor-now', 'keelwise', 'blog', 'how-rosie-works', 'privacy', 'terms', 'indicators']) {
      await assert.rejects(access(path.join(out, gone)), gone);
    }
    assert.equal(await readFile(path.join(out, 'index.html'), 'utf8'), landingHtml());
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});
