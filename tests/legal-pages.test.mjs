/**
 * Privacy Policy and Terms of Use: short plain-English pages, linked from the
 * footer, not added to the four-item masthead menu.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const legal = JSON.parse(readFileSync(path.join(root, 'data/legal.json'), 'utf8'));
const site = JSON.parse(readFileSync(path.join(root, 'data/homepage.json'), 'utf8'));
const { redirects } = JSON.parse(readFileSync(path.join(root, 'scripts/redirects.json'), 'utf8'));
const load = (file) => cheerio.load(readFileSync(path.join(root, file), 'utf8'));
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const words = (s) => norm(s).split(' ').filter(Boolean);

const menuFiles = [
  'index.html',
  'how-keelwise-trading-works/index.html',
  'indicators/index.html',
  'harbor-now/index.html',
  'blog/index.html',
  '404.html',
  'privacy/index.html',
  'terms/index.html',
];

test('legal: both pages are built, dark by default, one h1 each, and stay out of the menu', () => {
  assert.deepEqual(
    legal.pages.map((p) => [p.id, p.path, p.file]),
    [
      ['privacy', '/privacy/', 'privacy/index.html'],
      ['terms', '/terms/', 'terms/index.html'],
    ],
  );
  for (const p of legal.pages) {
    assert.ok(existsSync(path.join(root, p.file)), `${p.file} exists`);
    const $ = load(p.file);
    assert.equal($('html').attr('data-theme'), 'dark', `${p.file} defaults to dark`);
    assert.equal($('meta[name="color-scheme"]').attr('content'), 'dark');
    assert.equal($('h1').length, 1);
    assert.equal(norm($('h1').text()), p.heading);
    assert.equal($('form, input, textarea, select').filter((_, el) => $(el).closest('[data-contact]').length === 0).length, 0, `${p.file} has no forms outside the contact block`);
    assert.equal($('[data-contact-form]').length, 1, `${p.file} keeps the footer contact form`);
    const nav = $('.masthead__nav a')
      .map((_, el) => ({ text: norm($(el).text()), href: $(el).attr('href'), current: $(el).attr('aria-current') || null }))
      .get();
    assert.deepEqual(
      nav.map((l) => [l.text, l.href, l.current]),
      site.pages.map((pg) => [pg.nav, pg.path, null]),
      `${p.file} keeps the four-link menu and does not add itself`,
    );
  }
});

test('legal: the pages stay short and readable', () => {
  for (const p of legal.pages) {
    const $ = load(p.file);
    const count = words($('main').text()).length;
    assert.ok(count <= 350, `${p.file} should be about one screen (${count} words in main)`);
    assert.ok($('.prose h2').length >= 4, `${p.file} uses short headings`);
    assert.ok(!/hereinafter|pursuant|hereby|whereas|aforementioned|indemnif/i.test($('main').text()), `${p.file} avoids legalese`);
    assert.ok(!/draft|lawyer|attorney|pending review/i.test($('main').text()), `${p.file} must not mark itself as a draft`);
  }
});

test('legal: footer links appear on every built page, including Harbor editions and 404', () => {
  const files = [...menuFiles];
  for (const d of readdirSync(path.join(root, 'harbor-now'))) {
    if (existsSync(path.join(root, 'harbor-now', d, 'index.html'))) files.push(`harbor-now/${d}/index.html`);
  }
  for (const file of files) {
    const $ = load(file);
    const nav = $('footer .foot__legal');
    assert.equal(nav.length, 1, `${file} has one legal footer nav`);
    assert.equal(nav.attr('aria-label'), 'Legal');
    const links = nav.find('a').toArray().map((el) => [
      norm($(el).text()),
      $(el).attr('href'),
      $(el).attr('target') || null,
    ]);
    assert.deepEqual(
      links,
      [
        ['Privacy Policy', '/privacy/', null],
        ['Terms of Use', '/terms/', null],
        ['About results', '/terms/#about-results', null],
      ],
      `${file} footer legal links`,
    );
  }
});

const TWIN_SITE_LINE =
  "You're in the right place. keelwisetrading.com and limesignalworks.com carry the same pages, and LIME Signalworks is the flagship behind them.";

function builtSitePages() {
  const files = [
    'index.html',
    'how-keelwise-trading-works/index.html',
    'indicators/index.html',
    'indicators/thanks/index.html',
    'indicators/gift-thanks/index.html',
    'harbor-now/index.html',
    'blog/index.html',
    '404.html',
    'privacy/index.html',
    'terms/index.html',
    'try-keelwise-trading/index.html',
    'help/index.html',
    'guides/opening-your-account/index.html',
    'guides/forex-and-your-money/index.html',
    'what-youll-need/index.html',
    'meet-the-kw-alerts/index.html',
    'buy-keelwise-trading/thank-you/index.html',
  ];
  for (const dir of ['harbor-now', 'blog']) {
    for (const d of readdirSync(path.join(root, dir))) {
      if (existsSync(path.join(root, dir, d, 'index.html'))) files.push(`${dir}/${d}/index.html`);
    }
  }
  return files;
}

test('legal: every built site page carries the twin-site footer line as plain text, not links', () => {
  for (const file of builtSitePages()) {
    const $ = load(file);
    const line = $('footer .foot__twin');
    assert.equal(line.length, 1, `${file} has one twin-site footer line`);
    assert.equal(norm(line.text()), TWIN_SITE_LINE, `${file} twin-site wording`);
    assert.equal(line.find('a').length, 0, `${file} does not link the twin-site domains`);
    assert.equal($('footer a[href*="keelwisetrading.com"]').length, 0, `${file} has no keelwisetrading.com link`);
    // 2026-12-08 (Noal, 2:34 PM): the KW footer flagship line links "LIME Signalworks, LLC" to https://limesignalworks.com.
    const limeLinks = $('footer a[href*="limesignalworks.com"]');
    assert.equal(limeLinks.length, 1, `${file} has only the flagship footer link to limesignalworks.com`);
    assert.equal(limeLinks.attr('href'), 'https://limesignalworks.com', `${file} flagship link target`);
    assert.equal(limeLinks.text(), 'LIME Signalworks, LLC', `${file} flagship link text`);
    assert.equal(limeLinks.closest('.foot__note').length, 1, `${file} flagship link sits in the footer note`);
  }
});

test('legal: the footer has the Facebook Page link on every built page except Harbor Now, and no Instagram placeholder', () => {
  const facebook = 'https://www.facebook.com/profile.php?id=61596691006977';
  const harbor = ['harbor-now/index.html'];
  for (const d of readdirSync(path.join(root, 'harbor-now'))) {
    if (existsSync(path.join(root, 'harbor-now', d, 'index.html'))) harbor.push(`harbor-now/${d}/index.html`);
  }
  const files = [
    ...menuFiles.filter((f) => !f.startsWith('harbor-now/')),
    'privacy/index.html',
    'terms/index.html',
    'try-keelwise-trading/index.html',
    'help/index.html',
    'guides/opening-your-account/index.html',
    'guides/forex-and-your-money/index.html',
    'what-youll-need/index.html',
    'meet-the-kw-alerts/index.html',
    '404.html',
  ];
  for (const file of files) {
    const $ = load(file);
    const nav = $('footer .foot__social');
    assert.equal(nav.length, 1, `${file} has one social footer nav`);
    assert.equal(nav.attr('aria-label'), 'Social');
    const links = nav.find('a').toArray().map((el) => [
      norm($(el).text()),
      $(el).attr('href'),
      $(el).attr('target') || null,
      ($(el).attr('rel') || '').split(/\s+/).includes('noopener') ? 'noopener' : ($(el).attr('rel') || null),
    ]);
    assert.deepEqual(
      links,
      [['Facebook', facebook, '_blank', 'noopener']],
      `${file} footer Facebook link`,
    );
    assert.equal($('footer a[href*="instagram"]').length, 0, `${file} has no Instagram footer link`);
  }
  for (const file of harbor) {
    const $ = load(file);
    assert.equal($('footer .foot__social').length, 0, `${file} has no social footer nav`);
    assert.equal($('footer a[href*="facebook.com"]').length, 0, `${file} has no Facebook href`);
    assert.equal($('footer a[href*="instagram"]').length, 0, `${file} has no Instagram footer link`);
  }
});

test('legal: truthful product facts, no people, no profit promises, Schwab and tastytrade are named', () => {
  const privacy = norm(load('privacy/index.html')('main').text());
  const terms = norm(load('terms/index.html')('main').text());
  const both = `${privacy} ${terms}`;

  assert.match(privacy, /LIME Signalworks LLC/);
  assert.match(privacy, /LIME Signalworks LLC makes the Keelwise Trading server/);
  assert.match(privacy, /Windows PC/);
  assert.match(privacy, /broker keys/);
  assert.match(privacy, /sign-in tokens/);
  assert.match(privacy, /stay on (that|your|the customer's) PC|stay on that PC/i);
  assert.match(privacy, /do not receive them/i);
  assert.match(privacy, /do not sell them/i);
  assert.match(privacy, /Never send your key or secret to anyone/);
  assert.match(privacy, /has no accounts/i);
  assert.match(privacy, /contact form in the footer/i);
  assert.match(privacy, /TradingView username/i);
  assert.match(privacy, /Blog posts also have a comment box/i);
  assert.match(privacy, /did not add advertising or analytics/i);
  assert.match(privacy, /GoDaddy/);
  assert.match(privacy, /performance-monitoring script/);
  assert.match(privacy, /Chrome Remote Desktop/);
  assert.match(privacy, /share a code/);
  assert.match(privacy, /end the session at any time/);

  assert.match(terms, /educational tool/i);
  assert.match(terms, /not personalized investment advice/i);
  assert.doesNotMatch(terms, /not a promise of results/i);
  assert.doesNotMatch(terms, /Trading can lose money/);
  assert.match(terms, /You are responsible for your trades/);
  const about = load('terms/index.html')('#about-results');
  assert.equal(norm(about.text()), 'About results');
  assert.equal(
    norm(about.next('p').text()),
    'Start small, with money you are comfortable setting aside, and stay with an amount that lets you sleep at night. It is built to help you follow a steady, careful plan in your own broker account, and you remain in charge at every step. Results depend on each trader and the markets; LIME Signalworks offers general education and tools, not personal advice on what to buy.',
  );
  const indicators = load('terms/index.html')('#indicators');
  assert.equal(norm(indicators.text()), 'Indicators');
  const indicatorBlock = norm(indicators.parent().text());
  assert.match(indicatorBlock, /cancel any time/i);
  assert.match(indicatorBlock, /access runs to the end of the period you have already paid/i);
  assert.match(indicatorBlock, /not personalized investment advice/i);
  const refunds = load('terms/index.html')('#refunds');
  assert.equal(norm(refunds.text()), 'Refunds');
  const refundBlock = norm(refunds.parent().text());
  assert.match(refundBlock, /refunded within 7 days/i);
  assert.match(refundBlock, /refunded until it is claimed/i);

  assert.match(terms, /confirm click/);
  assert.match(terms, /Auto mode is optional/);
  assert.match(terms, /Only you can turn it on/);
  assert.match(terms, /Chrome Remote Desktop/);
  assert.ok(!/\bprofit\b/i.test(terms), 'terms must not promise profit; avoid the word');

  for (const name of ['sean', 'rechtman', 'noal', 'noel', 'elliott']) {
    assert.ok(!both.toLowerCase().includes(name), `legal pages must not name "${name}"`);
  }
  assert.ok(!/safety suit/i.test(both));
  assert.ok(!/rules?[-\s]+based/i.test(both));

  const schwab = both.toLowerCase().indexOf('schwab');
  assert.ok(schwab !== -1, 'Schwab is named');
  assert.ok(both.toLowerCase().includes('tastytrade'), 'tastytrade is named');
  assert.ok(!both.toLowerCase().includes('interactive brokers'), 'Interactive Brokers is not named');
  assert.doesNotMatch(both, /\bIBKR\b|\bIB Gateway\b|\bIB\b/);

  // Contact stays in the existing footer. The contact@ mailbox is not in the
  // footer until it works, so these pages have no mailto.
  for (const file of ['privacy/index.html', 'terms/index.html']) {
    const $ = load(file);
    assert.equal($('a[href^="mailto:"]').length, 0, `${file} has no mailto while the mailbox is down`);
    assert.equal($('main a[href^="mailto:"]').length, 0);
    assert.equal($('footer [data-contact-phone]').length, 1, `${file} keeps the footer telephone link`);
    $('a[href^="http"]').each((_, el) => {
      const href = $(el).attr('href');
      assert.ok($(el).attr('target') === '_blank' && /\bnoopener\b/.test($(el).attr('rel') || ''), `external link must open in a new window: ${href}`);
    });
  }
});

test('legal: old /privacy-policy and /terms-of-use paths redirect to the new pages', () => {
  const map = Object.fromEntries(redirects.map((r) => [r.source, r.destination]));
  assert.equal(map['/privacy-policy'], '/privacy/');
  assert.equal(map['/terms-of-use'], '/terms/');
});
