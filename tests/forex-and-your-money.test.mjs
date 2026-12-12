/**
 * Public guide at /guides/forex-and-your-money/, plus the short link
 * on the help FAQ.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import {
  FOREX_GUIDE_FILE,
  FOREX_GUIDE_PATH,
  FOREX_GUIDE_TITLE,
  FOREX_GUIDE_H1,
  FOREX_GUIDE_DESCRIPTION,
} from '../src/forex-and-your-money.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');
const load = (rel) => cheerio.load(read(rel));
const LINK_TEXT = "Here's a plain guide to forex and your money.";

test('forex guide: the built page exists, is indexable, and uses the site shell', () => {
  assert.equal(existsSync(path.join(root, FOREX_GUIDE_FILE)), true);
  const $ = load(FOREX_GUIDE_FILE);
  assert.equal($('title').text(), FOREX_GUIDE_TITLE);
  assert.equal($('meta[name="description"]').attr('content'), FOREX_GUIDE_DESCRIPTION);
  assert.equal($('link[rel="canonical"]').attr('href'), `https://www.limesignalworks.com${FOREX_GUIDE_PATH}`);
  assert.match($('meta[name="robots"]').attr('content') || '', /index/);
  assert.equal($('h1').length, 1);
  assert.equal($('h1').text(), FOREX_GUIDE_H1);
  assert.equal($('header, .masthead').length >= 1, true, 'has the site header');
  assert.equal($('footer').length, 1, 'has the site footer');
  assert.equal($('[data-guide="forex-and-your-money"]').length, 1);
});

test('forex guide: public wording covers the agreed points, with the explainer figures', () => {
  const $ = load(FOREX_GUIDE_FILE);
  const guide = $('[data-guide="forex-and-your-money"]');
  const text = guide.text();
  const body = guide.html() || '';

  assert.match(text, /buying one country's money with another's, like euros with dollars/);
  assert.match(text, /When one market sleeps, another wakes up/);
  assert.match(text, /Sunday 5 PM to Friday 5 PM Eastern/);
  assert.match(text, /Tokyo to London to New York/);
  assert.match(text, /Weekends are closed/);
  assert.match(text, /The busiest window is the morning, 8 to 11 AM Eastern, when London and New York are both open/);
  assert.match(text, /US stocks trade weekdays 9:30 AM to 4 PM Eastern/);
  assert.match(text, /interest rates between countries/);
  assert.match(text, /Jobs and inflation reports/);
  assert.match(text, /yen and the Swiss franc/);
  assert.match(text, /Canadian dollar often follows oil/);
  assert.match(text, /Time of day matters more than the calendar. Evenings and Sunday night are quiet/);
    assert.match(text, /Evenings and Sunday night are quiet/);
  assert.match(text, /central-bank and inflation news days/);
  assert.match(text, /holiday week usually moves less, and January usually moves more/);
  assert.match(text, /gentle lean, never a reason to trade on their own/);
  assert.match(text, /Banks often hold for minutes, everyday traders for hours, and hedge funds often for weeks/);
  assert.doesNotMatch(text, /the dollar will|2026|Dec(?:ember)?\s+\d/i);
  assert.match(text, /No commission/);
  assert.match(text, /1,000 euros \(a little over \$1,000\), that gap is about 14 cents/);
  assert.match(text, /small daily fee or credit/);
  assert.match(text, /about \$2 for every \$100 traded/);
  assert.match(text, /about 10 cents on that trade/);
  assert.match(text, /as small as 1 unit/);
  assert.match(text, /Schwab or tastytrade account stays as it is for stocks/);
  assert.match(text, /OANDA is a second account, only for currencies/);
  assert.match(text, /Margin works both ways/);
  assert.match(text, /Open your OANDA account first/);
  assert.match(text, /Then try it free in a practice account/);
  assert.match(text, /practice account/);
  assert.match(text, /pretend money/);
  assert.match(text, /Many learners then start small, in a practice account first/);
  assert.doesNotMatch(text, /Start with a free OANDA/);

  assert.doesNotMatch(body, /\bRosie\b/);
  assert.doesNotMatch(text, /\$3,000|\$3000/);
  assert.doesNotMatch(text, /coming soon|not ready|\blate\b|watch-only|add-on/i);
  assert.doesNotMatch(text, /\bpaper\b/i);
  assert.doesNotMatch(text, /Interactive Brokers|\bIBKR\b|\bVercel\b|\bRedis\b|\bUpstash\b|Cartel|Chrome Remote Desktop/i);
  assert.doesNotMatch(read(FOREX_GUIDE_FILE), /Tastytrade|TASTYTRADE/);
});

test('forex guide: lists longer than three items use list-groups-of-3', () => {
  const $ = load(FOREX_GUIDE_FILE);
  const lists = $('[data-guide="forex-and-your-money"] ul, [data-guide="forex-and-your-money"] ol');
  assert.equal(lists.length, 5);
  lists.each((_, el) => {
    const count = $(el).children('li').length;
    const hasClass = $(el).hasClass('list-groups-of-3');
    if (count > 3) {
      assert.equal(hasClass, true, `list of ${count} items needs list-groups-of-3`);
    } else {
      assert.equal(hasClass, false, `list of ${count} items should not use list-groups-of-3`);
    }
  });
});

test('forex guide: the official practice-account link opens in a new window', () => {
  const $ = load(FOREX_GUIDE_FILE);
  const link = $('[data-guide="forex-and-your-money"] a[href*="oanda.com"]');
  assert.equal(link.length, 1);
  assert.match(link.attr('href'), /how-to-create-oanda-demo-account/);
  assert.equal(link.attr('target'), '_blank');
  assert.match(link.attr('rel') || '', /noopener/);
});

test('help FAQ: has the short friendly link to the forex guide', () => {
  const help = load('help/index.html');
  const faq = help('#faq');
  assert.equal(faq.length, 1);
  const faqLink = faq.find(`a[href="${FOREX_GUIDE_PATH}"]`);
  assert.equal(faqLink.length, 1, 'FAQ has one link to the forex guide');
  assert.equal(faqLink.text().trim(), LINK_TEXT);
});
