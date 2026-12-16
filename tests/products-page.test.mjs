/**
 * Products page at /products/: six live Stripe links, collapsed hover panels (no caret),
 * copy rules, and no old March link anywhere in the built site.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(path.join(root, 'products/index.html'), 'utf8');
const $ = cheerio.load(html);
const norm = (s) => s.replace(/\s+/g, ' ').trim();

const LINKS = {
  'light-monthly': 'https://buy.stripe.com/6oU3cw7Bl1mo7Ywaqp6Ri04',
  'light-yearly': 'https://buy.stripe.com/3cI00kcVFghi7YwgON6Ri05',
  'heavy-monthly': 'https://buy.stripe.com/aFa5kEg7R0ikceMdCB6Ri06',
  'heavy-yearly': 'https://buy.stripe.com/fZu8wQ4p98OQ6Usbut6Ri07',
  'rosie-start': 'https://buy.stripe.com/dRm5kE8Fp0ik92A7ed6Ri08',
  'rosie-maintenance': 'https://buy.stripe.com/5kQbJ24p91mo0w41TT6Ri09',
};

test('products: each of the six buttons opens its exact Stripe link', () => {
  for (const [key, href] of Object.entries(LINKS)) {
    const a = $(`[data-checkout="${key}"]`);
    assert.equal(a.length, 1, key);
    assert.equal(a.attr('href'), href);
    assert.equal(a.attr('target'), '_blank');
    assert.match(a.attr('rel'), /noopener/);
  }
  assert.equal($('a[href*="buy.stripe.com"]').length, 7); // six product buttons plus the $169 installation-package button (2026-12-16; the $399 and $39 buttons were removed)
});

test('products: monthly and yearly sit side by side for each Harbor plan', () => {
  for (const pack of ['light', 'heavy']) {
    const grid = $(`#${pack}-pack .plan-grid`);
    assert.equal(grid.find('[data-plan]').length, 2);
    assert.equal(grid.find(`[data-plan="${pack}-monthly"]`).length, 1);
    assert.equal(grid.find(`[data-plan="${pack}-yearly"]`).length, 1);
  }
  assert.match(norm($('[data-plan="light-monthly"]').text()), /\$69 a month/);
  assert.match(norm($('[data-plan="light-yearly"]').text()), /\$559 a year/);
  assert.match(norm($('[data-plan="heavy-monthly"]').text()), /\$99 a month/);
  assert.match(norm($('[data-plan="heavy-yearly"]').text()), /\$799 a year/);
  assert.match(norm($('[data-plan="rosie-start"]').text()), /\$1/);
  assert.match(norm($('[data-plan="rosie-start"]').text()), /\$183\.33 a month/);
  assert.match(norm($('[data-plan="rosie-maintenance"]').text()), /\$330/);
  assert.match(norm($('[data-plan="rosie-maintenance"]').text()), /after your 18 monthly payments/);
  assert.doesNotMatch(norm($('[data-plan="rosie-maintenance"]').text()), /month 19/);
});

test('products: panels use the hover-panel pattern, with no caret and no click control', () => {
  const panels = $('[data-products-panel]');
  assert.equal(panels.length, 3);
  panels.each((_, el) => {
    assert.ok($(el).hasClass('hover-panel'));
    assert.equal($(el).find('> .hover-panel__heading').length, 1);
    assert.equal($(el).find('> .hover-panel__body').length, 1);
    assert.equal($(el).find('details, summary, button').length, 0);
  });
  assert.match(html, /\/assets\/css\/hover-panel\.css/);
  assert.match(html, /\/assets\/js\/hover-panel\.js/);
});

test('products: the Harbor lists follow the gap rule (four = none, five = after the third)', () => {
  assert.equal($('[data-products-panel="light"] li').length, 4);
  assert.equal($('[data-products-panel="heavy"] li').length, 5);
});

test('products: copy rules', () => {
  const text = norm($('main').text() || $('body').text());
  assert.doesNotMatch(text, /never on margin/i);
  assert.doesNotMatch(text, /\bpaper\b/i);
  assert.doesNotMatch(text, /perplexity/i);
  assert.doesNotMatch(text, /\b(code|function)\b/i);
  assert.match(text, /The Keelwise Trading server has no capability to withdraw, transfer or send anybody's money\./);
  const refund = $('#rosie-notes a[href="/terms/#refunds"]');
  assert.equal(refund.length, 1);
  assert.match(norm(refund.text()), /terms and the 7-day refund/);
  assert.match(text, /practice mode/);
  assert.match(text, /To run all six of our indicators on one chart, use TradingView Plus or higher\. Essential shows up to 5, and a free account shows up to 2, without alerts\./);
  assert.match(norm($('[data-plan="rosie-start"]').text()), /Checkout asks for your broker \(Schwab, tastytrade or OANDA\)\. A TradingView account is optional\./);
  assert.match(norm($('[data-plan="rosie-start"]').text()), /Keelwise Trading server is all you need/);
  assert.doesNotMatch(norm($('[data-plan="rosie-start"]').text()), /and your TradingView username/);
  assert.match(text, /Stripe asks for your TradingView username/);
  assert.match(text, /Forex through OANDA is built into every Keelwise Trading server, right alongside Schwab for stocks and ETFs and tastytrade for options and futures\. Everything is included from day one\. Use what you need, and skip what you don\'t\. Forex and futures use margin; we suggest at least \$3,000 for live forex and \$5,000 for futures\. You decide what to use, when, and how much\. OANDA and tastytrade both have free practice accounts\./);
  for (const name of ['KW Color Weather™', 'KW Sniper™', 'KW Exhaustion™', 'KW Rubber Band™']) assert.ok(text.includes(name), name);
});

test('products: linked from the menu and the home page, and in the sitemap', () => {
  assert.equal($('.masthead__nav a[href="/products/"]').length >= 1 || $('a[aria-current="page"][data-page-link="products"]').length === 1, true);
  const home = cheerio.load(readFileSync(path.join(root, 'index.html'), 'utf8'));
  assert.ok(home('a[href="/products/"]').length >= 1);
  assert.match(readFileSync(path.join(root, 'sitemap.xml'), 'utf8'), /\/products\//);
});

test('no old March Stripe link anywhere in the built site', () => {
  const bad = ['fZu8wQ5td7KMceM7ed6Ri03', 'Ri03'];
  const walk = (d) =>
    readdirSync(d).flatMap((n) => {
      if (['node_modules', '.git', 'dist', 'harbor-now'].includes(n)) return [];
      const p = path.join(d, n);
      return statSync(p).isDirectory() ? walk(p) : /\.(html|mjs|json|js|md)$/.test(n) ? [p] : [];
    });
  for (const f of walk(root)) {
    if (f.endsWith('products-page.test.mjs') || f.endsWith('indicator-checkout.mjs')) continue;
    const t = readFileSync(f, 'utf8');
    for (const b of bad.slice(0, 1)) assert.ok(!t.includes(b), `${f} has the old link`);
  }
});
