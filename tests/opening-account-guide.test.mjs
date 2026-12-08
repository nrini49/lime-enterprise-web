/**
 * Public guide at /guides/opening-your-account/, plus the short links
 * on the homepage pricing section and the help FAQ.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import {
  publicGuideMarkdown,
  WEEKLY_SIGNIN_PLAIN,
  GUIDE_H1,
  GUIDE_TITLE,
  GUIDE_DESCRIPTION,
  GUIDE_PATH,
} from '../src/opening-account-guide.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');
const load = (rel) => cheerio.load(read(rel));
const LINK_TEXT = "Here's how to open your account.";

test('guide: source is present and the public cut drops the internal section', () => {
  const source = read('data/guides/opening-your-account.md');
  assert.match(source, /<!-- INTERNAL/);
  assert.match(source, /Sources checked \(internal\)/);
  const pub = publicGuideMarkdown(source);
  assert.doesNotMatch(pub, /<!-- INTERNAL/);
  assert.doesNotMatch(pub, /Sources checked \(internal\)/);
  assert.doesNotMatch(pub, /weekly-sign-in/);
  assert.match(pub, new RegExp(WEEKLY_SIGNIN_PLAIN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('guide: the built page exists, is indexable, and uses the site shell', () => {
  const file = 'guides/opening-your-account/index.html';
  assert.equal(existsSync(path.join(root, file)), true);
  const $ = load(file);
  assert.equal($('title').text(), GUIDE_TITLE);
  assert.equal($('meta[name="description"]').attr('content'), GUIDE_DESCRIPTION);
  assert.equal($('link[rel="canonical"]').attr('href'), `https://www.limesignalworks.com${GUIDE_PATH}`);
  assert.match($('meta[name="robots"]').attr('content') || '', /index/);
  assert.equal($('h1').length, 1);
  assert.equal($('h1').text(), GUIDE_H1);
  assert.equal($('header, .masthead').length >= 1, true, 'has the site header');
  assert.equal($('footer').length, 1, 'has the site footer');
  assert.equal($('[data-guide="opening-your-account"]').length, 1);
});

test('guide: public wording is kept, with no internal sources and no weekly-sign-in link', () => {
  const html = read('guides/opening-your-account/index.html');
  const $ = cheerio.load(html);
  const guide = $('[data-guide="opening-your-account"]');
  const text = guide.text();
  const body = guide.html() || '';
  assert.match(text, /Your password stays with you/);
  assert.match(text, /plain individual cash brokerage account/);
  assert.match(text, /or an IRA if you'd like to use retirement money/);
  assert.match(text, /We'll show you the weekly sign-in when the Keelwise Trading server is set up on your computer/);
  assert.doesNotMatch(text, /Sources checked/);
  assert.doesNotMatch(body, /weekly-sign-in/);
  assert.equal($('a[href*="weekly-sign-in"]').length, 0);
  assert.doesNotMatch(body, /@limesignalworks\.com/);
  assert.equal(guide.find('a[href^="mailto:"]').length, 0);
  assert.doesNotMatch(body, /Interactive Brokers|\bIBKR\b|\bVercel\b|\bRedis\b|\bUpstash\b/i);
  // tastytrade stays lowercase as a name (allow it at the start of a sentence too,
  // which is still "tastytrade" in this guide).
  assert.doesNotMatch(html, /Tastytrade|TASTYTRADE/);
});

test('guide: official broker links stay and open in a new window', () => {
  const $ = load('guides/opening-your-account/index.html');
  const hrefs = $('a[href^="http"]').toArray().map((el) => $(el).attr('href'));
  for (const must of [
    'https://www.schwab.com/open-an-account',
    'https://onboard.schwab.com/retail/frontdoor.html?account=S1&channel=CWP&registrationType=Individual',
    'https://open.tastytrade.com/signup',
    'https://tastytrade.com/accounts/',
  ]) {
    assert.ok(hrefs.includes(must), `missing broker link ${must}`);
  }
  $('a[href^="http"]').each((_, el) => {
    const href = $(el).attr('href');
    assert.equal($(el).attr('target'), '_blank', `${href} must open in a new window`);
    assert.match($(el).attr('rel') || '', /noopener/);
  });
});

test('pricing and FAQ: each has the short friendly link, and nothing else was retitled', () => {
  const home = load('index.html');
  const pricing = home('#pricing');
  assert.equal(pricing.length, 1);
  const priceLink = pricing.find('a[href="/guides/opening-your-account/"]');
  assert.equal(priceLink.length, 1, 'pricing section has one link to the guide');
  assert.equal(priceLink.text().trim(), LINK_TEXT);
  assert.match(pricing.text(), /New to Schwab or tastytrade\?/);

  const help = load('help/index.html');
  const faq = help('#faq');
  assert.equal(faq.length, 1);
  const faqLink = faq.find('a[href="/guides/opening-your-account/"]');
  assert.equal(faqLink.length, 1, 'FAQ has one link to the guide');
  assert.equal(faqLink.text().trim(), LINK_TEXT);
  assert.match(faq.text(), /New to Schwab or tastytrade\?/);
});
