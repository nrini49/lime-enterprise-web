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
import { INDICATOR_CHECKOUT, INDICATOR_CONTACT_HREF, checkoutHref } from '../src/indicator-checkout.mjs';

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
  'To run all six of our indicators on one chart, use TradingView Plus or higher. Essential shows up to 5, and a free account shows up to 2, without alerts.';

test('indicators: the sales page is built; its tab is off the LIME menu', () => {
  assert.equal(offer.showGift, false, 'gift stays hidden until checkout works');
  assert.ok(existsSync(path.join(root, 'indicators/index.html')));
  assert.equal($('h1').length, 1);
  assert.equal(norm($('h1').text()), offer.heading);
  const nav = $('.masthead__nav a')
    .map((_, el) => ({ text: norm($(el).text()), href: $(el).attr('href'), current: $(el).attr('aria-current') || null }))
    .get();
  assert.equal(nav.find((l) => l.text === 'Indicators'), undefined, 'Indicators stays at its URL but is not a LIME tab');
  assert.ok(nav.some((l) => l.text === 'Home' && l.href === '/'));
  assert.ok(nav.some((l) => l.text === 'Harbor Crew' && l.href === '/harbor-crew/'));
  assert.equal(nav.length, 2);
});

test('indicators: the moved How Rosie Works section sits at the top, above the existing offer', () => {
  assert.equal($('main > .page-head').length, 1);
  assert.ok($('main > .page-head').has('h1').length);
  assert.equal($('main').children().eq(0).hasClass('page-head'), true, 'existing hero stays first');
  assert.equal($('main').children().eq(1).attr('id'), 'indicators', 'moved section is next, at the top of the page body');
  assert.equal($('main').children().eq(2).attr('id'), 'bundle', 'the rest of the offer is unchanged');
  assert.equal(norm($('#indicators-title').text()), 'Our TradingView indicators');
  // Self-link to this same page is gone.
  assert.equal($('#indicators a[href="/indicators/"]').length, 0);
});

test('indicators: three published scripts, exact titles, and the plan-limits line', () => {
  const text = visible();
  for (const name of [
    'KW Sniper™',
    'KW Exhaustion™ + KW Rubber Band™',
    'KW Notify™',
  ]) {
    assert.ok(text.includes(name), `missing script title: ${name}`);
  }
  assert.match(text, /A shares tool that, by written rules, checks the daily trend and the major indexes first, then marks the spots on the 5-minute chart where its rules line up, with a stop area and a target level marked by its rules\./);
  assert.match(text, /Daily trend filters use the last completed daily bar; its marks appear on the 5-minute chart/);
  assert.doesNotMatch(text, /guessing mid-candle|not guessing mid-candle|mid-candle/i);
  assert.match(text, /KW Rubber Band™ is a daily reading/);
  assert.match(text, /does not draw marks on the chart/);
  assert.doesNotMatch(text, /\bREADY\b|\bAIM\b/);
  assert.match(text, /FIRE alerts watch weekly and monthly charts and let you know when a FIRE Long or FIRE Short reading appears, so you can take a look\./);
  assert.match(text, /264 FIRE alerts in all/);
  assert.equal(norm($('[data-plan-limits]').text()).includes(PLAN_LIMITS), true);
  assert.ok(text.includes(PLAN_LIMITS));
  assert.match(text, /\$69/);
  assert.match(text, /\$559/);
  assert.match(text, /Cancel any time/);
  assert.match(text, /32% off/);
  assert.match(text, /\$3,300/);
  assert.match(text, /\$207/);
  assert.match(text, /It trades by its own written rules\. Every buy it makes comes with a protective stop at your broker/);
});

test('indicators: What you get says the indicators do not trade, and invites Rosie', () => {
  const bundle = $('#bundle .section__head');
  assert.match(norm(bundle.text()), /Choose LIME Harbor Master with three or six scripts/);
  const invite = $('[data-opening-invite]');
  assert.equal(invite.length, 1);
  assert.equal(
    norm(invite.text()),
    "See the Keelwise Trading server and let it take the helm.",
  );
  const link = invite.find('a[href="/try-keelwise-trading/"]');
  assert.equal(link.length, 1);
  assert.equal(norm(link.text()), 'See the Keelwise Trading server');
  assert.equal(link.attr('target') || null, null);
  const faq = $('.faq__item').filter((_, el) => norm($(el).find('.faq__q').text()) === 'Do these tools place trades?');
  assert.equal(faq.length, 1);
  assert.equal(
    norm(faq.find('.faq__a').text()),
    "No. The indicators mark and alert on your TradingView chart. The Keelwise Trading server is a separate product, and you don't need it for the chart tools.",
  );
  assert.doesNotMatch(visible(), /they do not place trades/i);
});

test('indicators: What you get links to Meet the KW alerts', () => {
  const link = $('[data-kw-alerts-link] a[href="/meet-the-kw-alerts/"]');
  assert.equal(link.length, 1);
  assert.equal(norm(link.text()), 'Meet the KW alerts');
  assert.equal(link.attr('target') || null, null);
  assert.match(norm($('[data-kw-alerts-link]').text()), /Watch Meet the KW alerts\./);
});

test('indicators: exactly one soft risk statement, and no leftover canon breaks', () => {
  const text = visible();
  assert.equal($('[data-risk-note]').length, 1);
  assert.match(norm($('[data-risk-note]').text()), /Trading carries risk/);
  assert.doesNotMatch(text, /coming soon|not yet available|\bbeta\b|in development|\bpaper\b|weather colour|mentor/i);
  assert.doesNotMatch(text, /not a promise|promise of results|win[- ]rate|profit/i);
  assert.doesNotMatch(text, /\bfive (tools|scripts|indicators)\b/i);
});

test('indicators: the gift section is in source but not rendered', () => {
  const text = visible();
  assert.equal($('[data-gift]').length, 0);
  assert.doesNotMatch(text, /\bgift\b/i);
  assert.ok(offer.gift.body.join(' ').includes("They don't need a TradingView username yet"));
  const email = readFileSync(path.join(root, 'docs/indicator-gift-claim-email.md'), 'utf8');
  assert.match(email, /Someone gave you a year of LIME Harbor Master/);
  assert.ok(email.includes(PLAN_LIMITS.replace('Works best', 'Works best') ) || email.toLowerCase().includes('works best on tradingview essential'));
  assert.ok(!text.includes('Someone gave you a year'), 'claim email is not on the page');
});

test('indicators: checkout buttons use the configurable URLs, and there is no checkout form', () => {
  assert.equal($('main form, main input, main textarea, main select').length, 0);
  const lightMonthly = $('[data-checkout="light-monthly"]');
  const lightYearly = $('[data-checkout="light-yearly"]');
  const heavyMonthly = $('[data-checkout="heavy-monthly"]');
  const heavyYearly = $('[data-checkout="heavy-yearly"]');
  assert.equal(lightMonthly.length, 1);
  assert.equal(lightYearly.length, 1);
  assert.equal(heavyMonthly.length, 1);
  assert.equal(heavyYearly.length, 1);
  assert.equal(lightMonthly.attr('href'), checkoutHref(INDICATOR_CHECKOUT['light-monthly'], 'light-monthly'));
  assert.equal(lightYearly.attr('href'), checkoutHref(INDICATOR_CHECKOUT['light-yearly'], 'light-yearly'));
  assert.equal(lightMonthly.attr('href'), '/?pack=lime-harbor-master&plan=monthly#contact');
  assert.equal(lightYearly.attr('href'), '/?pack=lime-harbor-master&plan=yearly#contact');
  assert.equal(heavyMonthly.attr('href'), '/?pack=lime-harbor-master&plan=monthly#contact');
  assert.equal(heavyYearly.attr('href'), '/?pack=lime-harbor-master&plan=yearly#contact');
  assert.equal(INDICATOR_CONTACT_HREF, '/#contact');
  assert.equal(checkoutHref('', 'gift'), '/#contact');
  assert.equal(checkoutHref('', 'light-monthly'), '/?pack=lime-harbor-master&plan=monthly#contact');
  assert.equal(checkoutHref('', 'heavy-yearly'), '/?pack=lime-harbor-master&plan=yearly#contact');
  assert.equal($('[data-checkout="gift"]').length, 0);
  assert.doesNotMatch(norm(lightMonthly.text() + ' ' + lightYearly.text()), /buy now/i);
  for (const btn of [lightMonthly, lightYearly, heavyMonthly, heavyYearly]) {
    assert.equal(btn.attr('target') || null, null);
  }
  assert.equal(norm(lightMonthly.text()), 'Ask for your access · $69 a month');
  assert.equal(norm(lightYearly.text()), 'Ask for your access · $559 for a year');
  assert.equal(norm(heavyMonthly.text()), 'Ask for your access · $99 a month');
  assert.equal(norm(heavyYearly.text()), 'Ask for your access · $799 for a year');
});

test('indicators: plan picker copy, terms link, and no on-site checkout form', () => {
  assert.equal(norm($('[data-checkout="light-monthly"]').text()), 'Ask for your access · $69 a month');
  assert.equal(norm($('[data-checkout="light-yearly"]').text()), 'Ask for your access · $559 for a year');
  const terms = $('#plans .plan-terms a[href="/terms/#indicators"]');
  assert.equal(terms.length, 1);
  assert.equal(norm(terms.text()), 'terms and the 7-day refund');
  assert.match(norm(terms.parent().text()), /See terms and the 7-day refund/);
  // The link sits with the plan prices, not as a second risk note.
  assert.equal($('[data-risk-note]').length, 1);
  assert.equal($('main form, main input, main textarea, main select, main [type="checkbox"]').length, 0);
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
  assert.match(emails, /Someone gave you a year of LIME Harbor Master/);
  assert.match(emails, /Your LIME gift is still unclaimed/);
  assert.ok(emails.includes('use TradingView Plus or higher'));
});

test('indicators: checkout has three Payment Link constants', () => {
  const keys = Object.keys(INDICATOR_CHECKOUT).sort();
  assert.ok(keys.includes('light-monthly') && keys.includes('light-yearly') && keys.includes('heavy-monthly') && keys.includes('heavy-yearly') && keys.includes('gift'));
  assert.equal(INDICATOR_CHECKOUT['light-monthly'], '');
  assert.equal(INDICATOR_CHECKOUT['heavy-yearly'], '');
  assert.equal(INDICATOR_CHECKOUT.gift, '');
});

test('indicators: live scripts link to their TradingView listings', () => {
  const listings = [
    ['https://www.tradingview.com/script/x0W4VIOU-KW-Sniper/', 'View KW Sniper™ on TradingView'],
    ['https://www.tradingview.com/script/GLuXFLAe-KW-Exhaustion-Rubber-Band/', 'View KW Exhaustion™ + KW Rubber Band™ on TradingView'],
    ['https://www.tradingview.com/script/mvcyY5Ja-KW-Notify/', 'View KW Notify™ on TradingView'],
    ['https://www.tradingview.com/script/gLb4aN8w-KW-Color-Weather/', 'View KW Color Weather™ on TradingView'],
    ['https://www.tradingview.com/script/duN9Rvjz-KW-ScalpAlert/', 'View KW ScalpAlert+™ on TradingView'],
    ['https://www.tradingview.com/script/8Zql7JOk-KW-Swing/', 'View KW Swing+™ on TradingView'],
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
    'KW Color Weather™',
    'KW Sniper™',
    'KW Exhaustion™ + KW Rubber Band™',
    'KW Notify™',
    'KW ScalpAlert+™',
    'KW Swing+™',
  ]);
  const withUrl = new Set(['KW Color Weather™', 'KW Sniper™', 'KW Exhaustion™ + KW Rubber Band™', 'KW Notify™', 'KW ScalpAlert+™', 'KW Swing+™']);
  for (const card of cards) {
    assert.equal(card.scripts, 1, card.name + ' needs its script URL');
  }
  assert.equal(cards.some((c) => c.name === 'Harbor Now'), false);
});

test('indicators: Notify step-away line, Harbor Now pack benefit, and Rosie pointer', () => {
  const text = visible();
  assert.match(text, /Set the KW Notify™ alerts in TradingView, and when one arrives, take a calm look at your chart\. Each alert is a friendly heads-up, and every choice stays yours\./);
  const harbor = $('[data-harbor-benefit]');
  assert.equal(harbor.length, 2);
  assert.match(norm(harbor.text()), /Includes the Harbor Now daily market note\./);
  const harborLink = harbor.find('a[href="/harbor-now/"]');
  assert.equal(harborLink.length, 2);
  for (const el of harborLink.toArray()) {
    assert.equal(norm($(el).text()), 'Harbor Now daily market note');
    assert.equal($(el).attr('target') || null, null);
  }
  // The moved section keeps its disclaimer ("they don't predict or decide for you").
  // Other predict/forecast/guarantee/prophet claims stay banned.
  assert.match(text, /they don['\u2019]t predict or decide for you/);
  assert.doesNotMatch(text.replace(/they don['\u2019]t predict or decide for you/g, ''), /prophet|predict|forecast|guarantee/i);
  const pointer = $('[data-rosie-pointer]');
  assert.equal(pointer.length, 1);
  assert.match(norm(pointer.text()), /If you'd rather have the Keelwise Trading server follow its rules for you, on your computer, see it/);
  assert.match(norm(pointer.text()), /It trades by its own written rules\. Every buy it makes comes with a protective stop at your broker/);
  const rosieLink = pointer.find('a[href="/how-keelwise-trading-works/"]');
  assert.equal(rosieLink.length, 1);
  assert.equal(norm(rosieLink.text()), 'the Keelwise Trading server');
  assert.equal(rosieLink.attr('target') || null, null);
});

test('indicators: LIME Harbor Master is offered, and the page never says seven', () => {
  const text = visible();
  assert.match(text, /LIME Harbor Master \(three scripts\)/);
  assert.match(text, /LIME Harbor Master \(six scripts\)/);
  assert.doesNotMatch(text, /Sniper Pack/);
  assert.doesNotMatch(text, /Weather Pack/);
  assert.doesNotMatch(text, /The Harbor Set/);
  assert.match(text, /KW Color Weather™/);
  assert.match(text, /KW ScalpAlert\+™/);
  assert.match(text, /KW Swing\+™/);
  assert.doesNotMatch(text, /\bseven\b/i);
  assert.equal($('[data-pack="light"]').length, 1);
  assert.equal($('[data-pack="heavy"]').length, 1);
  assert.equal($('[data-pack="sniper"]').length, 0);
  assert.equal($('[data-pack="weather"]').length, 0);
  assert.equal($('[data-pack="harbor-set"]').length, 0);
  assert.equal($('h2#plans-title').text().trim(), 'Choose a pack');
});

test('indicators: each question answer sits in its own hover panel', () => {
  const html = readFileSync(new URL('../indicators/index.html', import.meta.url), 'utf8');
  const $ = cheerio.load(html);
  const items = $('#faq .faq__item');
  assert.ok(items.length >= 1);
  items.each((_, el) => {
    const item = $(el);
    assert.ok(item.hasClass('hover-panel'));
    assert.equal(item.children('.hover-panel__heading').find('.faq__q').length, 1);
    assert.ok(item.children('.hover-panel__body').find('.faq__a').length >= 1);
  });
  assert.match(html, /\/assets\/css\/hover-panel\.css/);
  assert.match(html, /\/assets\/js\/hover-panel\.js/);
});

test('indicators: question panels start open until hover-panel.js runs', () => {
  const html = readFileSync(new URL('../indicators/index.html', import.meta.url), 'utf8');
  assert.match(html, /class="faq__item hover-panel hover-panel--wait-js"/);
  assert.doesNotMatch(html, /hover-panel-ready/);
  const css = readFileSync(new URL('../assets/css/hover-panel.css', import.meta.url), 'utf8');
  assert.match(css, /html:not\(\.hover-panel-ready\) \.hover-panel\.hover-panel--wait-js > \.hover-panel__body/);
  const js = readFileSync(new URL('../assets/js/hover-panel.js', import.meta.url), 'utf8');
  assert.match(js, /classList\.add\('hover-panel-ready'\)/);
});


test('indicators: gift confirmation source matches the saved page so Harbor Now can publish', async () => {
  const { execFileSync } = await import('node:child_process');
  const gift = cheerio.load(readFileSync(path.join(root, 'indicators/gift-thanks/index.html'), 'utf8'));
  const paragraphs = gift('main p, main li').toArray().map(el => norm(gift(el).text()));
  const source = offer.confirmation.gift.body.map(line => norm(line.replace(/^- /, '')));
  for (const line of source) assert.ok(paragraphs.includes(line), 'Gift confirmation page differs from its source: ' + line);

  // The publishing workflow rebuilds first; compare with the saved commit too,
  // because a rebuild would otherwise hide a stale committed page.
  if (existsSync(path.join(root, '.git'))) {
    const saved = cheerio.load(execFileSync('git', ['show', 'HEAD:indicators/gift-thanks/index.html'], { cwd: root, encoding: 'utf8' }));
    const savedText = norm(saved('main').text());
    for (const line of source) assert.ok(savedText.includes(line), 'Committed gift confirmation page differs from its source: ' + line);
  }
});
