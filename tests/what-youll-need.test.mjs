/**
 * Public "What you'll need" page at /what-youll-need/.
 * Self-hosted video, the five setup items in the approved wording and
 * order, a link from Help and Try Rosie, and no forbidden public terms.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import {
  PAGE_FILE,
  PAGE_PATH,
  PAGE_H1,
  VIDEO_SRC,
  VIDEO_POSTER,
  HARBOR_CREW_EMAIL,
} from '../src/what-youll-need.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const menuLabels = JSON.parse(readFileSync(path.join(root, 'data/homepage.json'), 'utf8')).pages.map((p) => p.nav);
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const load = (file) => cheerio.load(readFileSync(path.join(root, file), 'utf8'));
const visible = (file) => {
  const html = readFileSync(path.join(root, file), 'utf8');
  const clone = cheerio.load(html);
  clone('script, style, .sr-only').remove();
  return norm(clone('body').text());
};

test('what-youll-need: page is built, indexable, and not in the main menu', () => {
  assert.ok(existsSync(path.join(root, PAGE_FILE)), `${PAGE_FILE} exists`);
  const $ = load(PAGE_FILE);
  assert.equal($('[data-what-youll-need]').length, 1);
  assert.equal($('meta[name="robots"]').attr('content'), 'index, follow');
  assert.equal($('link[rel="canonical"]').attr('href'), `https://www.limesignalworks.com${PAGE_PATH}`);
  assert.equal($('h1').length, 1);
  assert.equal(norm($('h1').text()), PAGE_H1);
  const labels = $('.masthead__nav a')
    .map((_, el) => norm($(el).text()))
    .get();
  assert.deepEqual(labels, menuLabels);
  assert.equal($('.masthead__nav a[aria-current]').length, 0);
  assert.equal($('.masthead__nav a[href*="what-youll-need"]').length, 0);
  assert.equal($('form, input, textarea, select').filter((_, el) => $(el).closest('[data-contact]').length === 0).length, 0);
  assert.equal($('[data-contact-form]').length, 1);
});

test('what-youll-need: self-hosted video has a poster, controls, and no autoplay', () => {
  const $ = load(PAGE_FILE);
  const video = $('[data-what-youll-need] video');
  assert.equal(video.length, 1);
  assert.equal(video.attr('src'), VIDEO_SRC);
  assert.equal(video.attr('poster'), VIDEO_POSTER);
  assert.ok(video.attr('controls') !== undefined, 'player has controls');
  assert.equal(video.attr('autoplay'), undefined);
  assert.equal(video.attr('muted'), undefined);
  assert.equal(video.attr('loop'), undefined);
  const videoFile = path.join(root, VIDEO_SRC);
  const posterFile = path.join(root, VIDEO_POSTER);
  assert.ok(existsSync(videoFile) && statSync(videoFile).isFile(), `${VIDEO_SRC} exists`);
  assert.ok(existsSync(posterFile) && statSync(posterFile).isFile(), `${VIDEO_POSTER} exists`);
  assert.ok(statSync(videoFile).size > 1000, 'video file is not empty');
  const html = readFileSync(path.join(root, PAGE_FILE), 'utf8');
  assert.doesNotMatch(html, /<track\b/i, 'no captions track; other site videos do not have them');
  const ld = JSON.parse($('script[type="application/ld+json"]').text());
  const obj = (ld['@graph'] || []).find((n) => n['@type'] === 'VideoObject');
  assert.ok(obj, 'JSON-LD includes a VideoObject');
  assert.equal(obj.name, PAGE_H1);
  assert.equal(obj.contentUrl, `https://www.limesignalworks.com${VIDEO_SRC}`);
  assert.equal(obj.thumbnailUrl, `https://www.limesignalworks.com${VIDEO_POSTER}`);
  assert.equal(obj.duration, 'PT1M11S');
  assert.equal($('meta[property="og:image"]').attr('content'), `https://www.limesignalworks.com${VIDEO_POSTER}`);
});

test('what-youll-need: the five items, close, email, and risk line use the approved wording', () => {
  const $ = load(PAGE_FILE);
  const items = $('[data-what-youll-need] .need-list > li')
    .toArray()
    .map((el) => {
      const note = norm($(el).find('p.need-list__note').not('[data-crypto-owned], [data-crypto-owned-close]').text());
      const title = norm($(el).clone().find('.need-list__note').remove().end().text());
      return { title, note };
    });
  assert.deepEqual(
    items.map((i) => i.title),
    [
      'Grok Bot',
      'Your Schwab account, or a new tastytrade account',
      'Remote Help (free, from Google)',
    ],
  );
  assert.equal(
    items[1].note,
    'Both tastytrade and OANDA offer practice accounts.',
  );
  items.forEach((i, idx) => {
    if (idx !== 1) assert.equal(i.note, '');
  });
  const $b = load(PAGE_FILE);
  const brokerItem = $b('[data-what-youll-need] .need-list > li').eq(1);
  const markets = brokerItem.find('ul[data-broker-markets] > li');
  assert.deepEqual(
    markets.map((_, el) => norm($b(el).text())).get(),
    [
      'Schwab: stocks, ETFs, options and crypto',
      'tastytrade: stocks, ETFs, options, futures and crypto',
      'OANDA: forex and crypto',
    ],
  );
  assert.equal($b('[data-what-youll-need] ul[data-broker-markets]').length, 1, 'broker market list appears once, under the broker item');
  assert.ok(
    brokerItem.find('p.need-list__note').next('ul[data-broker-markets]').length === 1,
    'broker market list sits under the practice-accounts line',
  );
  const $c = load(PAGE_FILE);
  const cryptoItem = $c('[data-what-youll-need] .need-list > li').eq(1);
  const cryptoLead = cryptoItem.find('p[data-crypto-owned]');
  assert.equal(cryptoLead.length, 1, 'crypto note appears once, inside the broker item');
  assert.equal($c('[data-what-youll-need] [data-crypto-owned]').length, 1);
  assert.ok(cryptoLead.hasClass('need-list__note'), 'crypto note uses the note style');
  assert.equal(cryptoLead.find('strong').length, 1, 'lead-in is bold');
  assert.equal(norm(cryptoLead.find('strong').text()), 'Crypto you already own.');
  assert.equal(
    norm(cryptoLead.text()),
    "Crypto you already own. Here's what each broker lets you do with coins from your own wallet:",
  );
  assert.ok(
    cryptoItem.find('ul[data-broker-markets]').next('p[data-crypto-owned]').length === 1,
    'crypto note sits directly under the broker-markets list',
  );
  const cryptoList = cryptoLead.next('ul[data-crypto-owned-list]');
  assert.equal(cryptoList.length, 1, 'crypto broker list follows the lead-in');
  assert.ok(cryptoList.hasClass('need-list__note'), 'crypto broker list uses the note style');
  assert.deepEqual(
    cryptoList.children('li').map((_, el) => norm($c(el).text())).get(),
    [
      'Schwab: move in Bitcoin and Ethereum (still in beta), sell for dollars, then move the cash to your Schwab brokerage account to trade.',
      'tastytrade: deposit coins from your own wallet. Stablecoins like USDC become cash you can trade with right away.',
      "OANDA: coins can't move in or out, but you can buy and sell 9 coins with dollars inside the account.",
    ],
  );
  const cryptoClose = cryptoList.next('p[data-crypto-owned-close]');
  assert.equal(cryptoClose.length, 1, 'closing line follows the crypto broker list');
  assert.ok(cryptoClose.hasClass('need-list__note'), 'closing line uses the note style');
  assert.equal(
    norm(cryptoClose.text()),
    'At all three, crypto is held or sold for dollars, not used as collateral or margin. Your crypto becomes trading money once you sell it.',
  );
  assert.equal(cryptoClose.next().length, 0, 'closing line ends the broker item');
  const text = visible(PAGE_FILE);
  assert.match(text, /Getting the Keelwise Trading server ready takes three things\./);
  assert.match(text, /A TradingView account is optional\. It's good to have one, and we suggest learning to use it, but the Keelwise Trading server is all you need\./);
  assert.match(text, /Leave your PC on\./);
  assert.match(text, /Questions\? Email harbor@limesignalworks\.com\./);
  assert.equal(norm($('[data-risk-note]').text()), 'Trading has risk. This is for learning and education.');
  const mail = $('[data-what-youll-need] a[href^="mailto:"]');
  assert.equal(mail.length, 1);
  assert.equal(mail.attr('href'), `mailto:${HARBOR_CREW_EMAIL}`);
  assert.equal(norm(mail.text()), HARBOR_CREW_EMAIL);
  assert.equal(mail.attr('target') || null, null);
  assert.match(text, /tastytrade/);
  assert.doesNotMatch(text, /Tastytrade|TastyTrade|TASTYTRADE/);
  assert.doesNotMatch(text, /Chrome Remote Desktop|Vercel|\bIBKR\b|\bIB\b|Interactive Brokers|Redis|Upstash/i);
  // Dec 16, 2026: the approved "Crypto you already own" note says Schwab's crypto transfers are "(still in beta)".
  assert.doesNotMatch(text.replace(/\(still in beta\)/g, ''), /\bpaper\b|\bbeta\b|free trial|free month/i);
  assert.doesNotMatch(text, /Nrini|win rate|scores? \d|\$\d/);
});

test('what-youll-need: Help and Try Rosie link to the page in the same window', () => {
  for (const file of ['help/index.html', 'try-keelwise-trading/index.html']) {
    const $ = load(file);
    const link = $(`a[href="${PAGE_PATH}"]`);
    assert.ok(link.length >= 1, `${file} links to ${PAGE_PATH}`);
    assert.equal(norm(link.first().text()), PAGE_H1);
    assert.equal(link.first().attr('target') || null, null);
    assert.match(visible(file), /Getting the Keelwise Trading server ready takes three things/);
  }
});
