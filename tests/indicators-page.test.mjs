/**
 * LIME indicator sales page at /indicators/.
 * Gift copy stays in source and is not rendered until showGift is true.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { INDICATOR_CHECKOUT, INDICATOR_CHECKOUT_MAILTO, checkoutHref } from '../src/indicator-checkout.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const offer = JSON.parse(readFileSync(path.join(root, 'data/indicators-offer.json'), 'utf8'));
const html = readFileSync(path.join(root, 'indicators/index.html'), 'utf8');
const $ = cheerio.load(html);
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const visible = () => {
  const clone = cheerio.load(html);
  clone('script, style, .sr-only').remove();
  return norm(clone('body').text());
};
const PLAN_LIMITS =
  'Works best on TradingView Essential or higher; a free account can view up to 2 at a time without alerts.';

test('indicators: the sales page is built and is in the shared menu', () => {
  assert.equal(offer.showGift, false, 'gift stays hidden until checkout works');
  assert.ok(existsSync(path.join(root, 'indicators/index.html')));
  assert.equal($('h1').length, 1);
  assert.equal(norm($('h1').text()), offer.heading);
  const nav = $('.masthead__nav a')
    .map((_, el) => ({ text: norm($(el).text()), href: $(el).attr('href'), current: $(el).attr('aria-current') || null }))
    .get();
  assert.equal(nav.find((l) => l.text === 'Indicators').current, 'page');
  assert.equal(nav.find((l) => l.text === 'Indicators').href, '#main');
  assert.ok(nav.some((l) => l.text === 'Home' && l.href === '/'));
});

test('indicators: six published scripts, exact titles, and the plan-limits line', () => {
  const text = visible();
  for (const name of [
    'LIME Sniper',
    'LIME 4 Exhaustion™ + Stretch + Rubber Band',
    'LIME 6 Notify™',
    'LIME Weather',
    'LIME Scalp Watch',
    'Swing+',
  ]) {
    assert.ok(text.includes(name), `missing script title: ${name}`);
  }
  assert.match(text, /A separate pane and a small table that color the chart's momentum into a four-color weather reading and a seven-band map, and show whether a squeeze is on or off/);
  assert.match(text, /A table of ten symbols showing price, the previous bar, percent change, and a short-term Long, Short, or Neutral bias/);
  assert.doesNotMatch(text, /LIME Trend Tracking|\bseven-tool\b|\bseven scripts\b|\bseven-script\b/i);
  assert.match(text, /It checks the daily trend and SPY\/QQQ first, then marks 5-minute entries, a stop area and a first target by clear written rules/);
  assert.match(text, /Daily trend filters use the last completed daily bar; entries trigger on the 5-minute chart/);
  assert.doesNotMatch(text, /guessing mid-candle|not guessing mid-candle|mid-candle/i);
  assert.match(text, /Stretch and Rubber Band are daily readings/);
  assert.match(text, /does not draw marks on the chart/);
  assert.doesNotMatch(text, /\bREADY\b|\bAIM\b|\bFIRE\b/);
  assert.equal(norm($('[data-plan-limits]').text()).includes(PLAN_LIMITS), true);
  assert.ok(text.includes(PLAN_LIMITS));
  assert.match(text, /\$99/);
  assert.match(text, /\$799/);
  assert.match(text, /\$22/);
  assert.match(text, /\$179/);
  assert.match(text, /\$49/);
  assert.match(text, /you keep that price and receive the full pack/);
  assert.match(text, /Cancel any time/);
  assert.match(text, /32% off/);
  assert.match(text, /\$3,300/);
  assert.match(text, /\$147/);
  assert.match(text, /trades by her own written rules, with a stop on every position/);
});

test('indicators: exactly one soft risk statement, and no leftover canon breaks', () => {
  const text = visible();
  assert.equal($('[data-risk-note]').length, 1);
  assert.match(norm($('[data-risk-note]').text()), /Trading carries risk/);
  assert.doesNotMatch(text, /coming soon|not yet available|\bbeta\b|in development|\bpaper\b|(?<!four-)Color Weather|weather colour|mentor/i);
  assert.doesNotMatch(text, /not a promise|promise of results|win[- ]rate|profit/i);
  assert.doesNotMatch(text, /\b(five|seven) (tools|scripts|indicators)\b/i);
});

test('indicators: the gift section is in source but not rendered', () => {
  const text = visible();
  assert.equal($('[data-gift]').length, 0);
  assert.doesNotMatch(text, /\bgift\b/i);
  assert.ok(offer.gift.body.join(' ').includes("They don't need a TradingView username yet"));
  const email = readFileSync(path.join(root, 'docs/indicator-gift-claim-email.md'), 'utf8');
  assert.match(email, /Someone gave you a year of the LIME indicator bundle/);
  assert.ok(email.includes(PLAN_LIMITS.replace('Works best', 'Works best') ) || email.toLowerCase().includes('works best on tradingview essential'));
  assert.ok(!text.includes('Someone gave you a year'), 'claim email is not on the page');
});

test('indicators: checkout buttons use the configurable URLs, and there is no form', () => {
  assert.equal($('form, input, textarea, select').length, 0);
  const monthly = $('[data-checkout="monthly"]');
  const yearly = $('[data-checkout="yearly"]');
  assert.equal(monthly.length, 1);
  assert.equal(yearly.length, 1);
  assert.equal(monthly.attr('href'), checkoutHref(INDICATOR_CHECKOUT.monthly, 'monthly'));
  assert.equal(yearly.attr('href'), checkoutHref(INDICATOR_CHECKOUT.yearly, 'yearly'));
  assert.equal(monthly.attr('href'), INDICATOR_CHECKOUT_MAILTO.monthly);
  assert.equal(yearly.attr('href'), INDICATOR_CHECKOUT_MAILTO.yearly);
  assert.match(monthly.attr('href'), /^mailto:contact@limesignalworks\.com\?subject=/);
  assert.match(decodeURIComponent(monthly.attr('href')), /LIME Indicators monthly \$99/);
  assert.match(decodeURIComponent(yearly.attr('href')), /LIME Indicators yearly \$799/);
  assert.match(decodeURIComponent(monthly.attr('href')), /Please include your TradingView username so we can add your access/);
  assert.match(decodeURIComponent(yearly.attr('href')), /Please include your TradingView username so we can add your access/);
  const singleM = $('[data-checkout="single-monthly"]');
  const singleY = $('[data-checkout="single-yearly"]');
  assert.equal(singleM.length, 1);
  assert.equal(singleY.length, 1);
  assert.equal(singleM.attr('href'), INDICATOR_CHECKOUT_MAILTO.singleMonthly);
  assert.equal(singleY.attr('href'), INDICATOR_CHECKOUT_MAILTO.singleYearly);
  assert.match(decodeURIComponent(singleM.attr('href')), /LIME Indicators single tool \$22/);
  assert.match(decodeURIComponent(singleY.attr('href')), /LIME Indicators single tool \$179/);
  assert.match(decodeURIComponent(singleM.attr('href')), /which single tool you want/);
  assert.doesNotMatch(decodeURIComponent(INDICATOR_CHECKOUT_MAILTO.gift), /TradingView username/);
  assert.equal($('[data-checkout="gift"]').length, 0);
  assert.doesNotMatch(norm(monthly.text() + ' ' + yearly.text()), /buy now/i);
  assert.equal(monthly.attr('target') || null, null);
  assert.equal(yearly.attr('target') || null, null);
});

test('indicators: plan picker copy, terms link, and no on-site checkout form', () => {
  assert.equal(norm($('[data-checkout="monthly"]').text()), 'Pay $99 a month');
  assert.equal(norm($('[data-checkout="yearly"]').text()), 'Pay $799 for a year');
  assert.equal(norm($('[data-checkout="single-monthly"]').text()), 'Pay $22 a month for one tool');
  assert.equal(norm($('[data-checkout="single-yearly"]').text()), 'Pay $179 a year for one tool');
  assert.match(norm($('[data-single-price]').text()), /Any one script is \$22 a month or \$179 a year/);
  assert.match(norm($('[data-early-buyer]').text()), /you keep that price and receive the full pack/);
  const terms = $('.plan-grid').nextAll('.plan-terms').first().find('a[href="/terms/#indicators"]');
  assert.equal(terms.length, 1);
  assert.equal(norm(terms.text()), 'terms and the 7-day refund');
  assert.match(norm(terms.parent().text()), /See terms and the 7-day refund/);
  // The link sits with the plan prices, not as a second risk note.
  assert.equal($('[data-risk-note]').length, 1);
  assert.equal($('form, input, textarea, select, [type="checkbox"]').length, 0);
});

test('indicators: confirmation pages exist, and gift-thanks is not linked from the sales page', () => {
  assert.ok(existsSync(path.join(root, 'indicators/thanks/index.html')));
  assert.ok(existsSync(path.join(root, 'indicators/gift-thanks/index.html')));
  const thanks = cheerio.load(readFileSync(path.join(root, 'indicators/thanks/index.html'), 'utf8'));
  const giftThanks = cheerio.load(readFileSync(path.join(root, 'indicators/gift-thanks/index.html'), 'utf8'));
  assert.match(norm(thanks('h1').text()), /You’re in\. We’re adding your access today\./);
  assert.match(norm(giftThanks('h1').text()), /Your gift is ready to be claimed\./);
  assert.equal(thanks('a[href="/terms/#indicators"]').length, 1);
  assert.equal($('a[href="/indicators/gift-thanks/"], a[href*="gift-thanks"]').length, 0);
  assert.doesNotMatch(visible(), /Your gift is ready to be claimed/);
  assert.equal(thanks('meta[name="robots"]').attr('content'), 'noindex, nofollow');
  const emails = readFileSync(path.join(root, 'docs/indicator-emails.md'), 'utf8');
  assert.match(emails, /Your LIME indicator access is being added today/);
  assert.match(emails, /Someone gave you a year of the LIME indicator bundle/);
  assert.match(emails, /Your LIME gift is still unclaimed/);
  assert.ok(emails.includes(PLAN_LIMITS.replace('Works best', 'work best')) || /work best on TradingView Essential/i.test(emails));
});

test('indicators: checkout has pack and single-tool Payment Link constants', () => {
  assert.deepEqual(Object.keys(INDICATOR_CHECKOUT).sort(), ['gift', 'monthly', 'singleMonthly', 'singleYearly', 'yearly']);
  for (const key of Object.keys(INDICATOR_CHECKOUT)) assert.equal(INDICATOR_CHECKOUT[key], '');
});

test('indicators: live scripts link to their TradingView listings, and Swing+ waits', () => {
  const listings = [
    ['https://www.tradingview.com/script/6cXoOnUg-LIME-Sniper/', 'View LIME Sniper on TradingView'],
    ['https://www.tradingview.com/script/hWjgmcys-LIME-4-Exhaustion-Stretch-Rubber-Band/', 'View LIME 4 on TradingView'],
    ['https://www.tradingview.com/script/WnKnJiYe-LIME-6-Notify/', 'View LIME 6 Notify on TradingView'],
    ['https://www.tradingview.com/script/Uc0ZFUsh-LIME-Weather/', 'View LIME Weather on TradingView'],
    ['https://www.tradingview.com/script/RJZvQoSy-LIME-Scalp-Watch/', 'View LIME Scalp Watch on TradingView'],
  ];
  assert.equal($('a[href*="tradingview.com/script/"]').length, listings.length);
  for (const [url, label] of listings) {
    const link = $('a[href="' + url + '"]');
    assert.equal(link.length, 1, 'missing listing: ' + url);
    assert.equal(norm(link.text()), label);
    assert.equal(link.attr('target'), '_blank');
    assert.match(String(link.attr('rel') || ''), /noopener/);
  }
  const cards = $('.gallery--offer .artwork').toArray().map((el) => ({
    name: norm($(el).find('h3').first().text()),
    scripts: $(el).find('a[href*="tradingview.com/script/"]').length,
  }));
  assert.deepEqual(cards.map((c) => c.name), [
    'LIME Sniper',
    'LIME 4 Exhaustion™ + Stretch + Rubber Band',
    'LIME 6 Notify™',
    'LIME Weather',
    'LIME Scalp Watch',
    'Swing+',
  ]);
  for (const card of cards) {
    const expect = card.name === 'Swing+' ? 0 : 1;
    assert.equal(card.scripts, expect, card.name + ' script URL count');
  }
  assert.equal(cards.some((c) => c.name === 'Harbor Now'), false);
});

test('indicators: Notify step-away line, Harbor Now pack benefit, and Rosie pointer', () => {
  const text = visible();
  assert.match(text, /Set the Notify alerts in TradingView, step away from the screen, and come back when a BUY, EXIT or TRIM alert fires/);
  const harbor = $('[data-harbor-benefit]');
  assert.equal(harbor.length, 1);
  assert.match(norm(harbor.text()), /Includes the Harbor Now daily market note, a daily read on the market/);
  const harborLink = harbor.find('a[href="/harbor-now/"]');
  assert.equal(harborLink.length, 1);
  assert.equal(norm(harborLink.text()), 'Harbor Now daily market note');
  assert.equal(harborLink.attr('target') || null, null);
  assert.doesNotMatch(text, /prophet|predict|forecast|guarantee/i);
  const pointer = $('[data-rosie-pointer]');
  assert.equal(pointer.length, 1);
  assert.match(norm(pointer.text()), /without sitting at a screen/);
  assert.match(norm(pointer.text()), /trades by her own written rules, with a stop on every position/);
  const rosieLink = pointer.find('a[href="/how-rosie-works/"]');
  assert.equal(rosieLink.length, 1);
  assert.equal(norm(rosieLink.text()), 'Rosie');
  assert.equal(rosieLink.attr('target') || null, null);
});
