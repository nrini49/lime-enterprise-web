/**
 * Public Harbor Crew page at /harbor-crew/: patch story, the crew (first names and roles),
 * and the shirts (by note, no checkout).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { PAGE_FILE, PAGE_PATH, PAGE_H1, CREW, SHIRTS, SIZES, PATCH_IMG, HARBOR_CREW_EMAIL } from '../src/harbor-crew-page.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const html = readFileSync(path.join(root, PAGE_FILE), 'utf8');
const $ = cheerio.load(html);
const visible = () => {
  const clone = cheerio.load(html);
  clone('script, style, .sr-only').remove();
  return norm(clone('body').text());
};

test('harbor-crew: built, indexable, and linked from the footer (the Crew page stays the menu entry)', () => {
  assert.ok(existsSync(path.join(root, PAGE_FILE)));
  assert.equal($('[data-harbor-crew]').length, 1);
  assert.equal($('meta[name="robots"]').attr('content'), 'index, follow');
  assert.equal($('link[rel="canonical"]').attr('href'), `https://www.limesignalworks.com${PAGE_PATH}`);
  assert.equal($('h1').length, 1);
  assert.equal(norm($('h1').text()), PAGE_H1);
  const foot = $('footer .foot__support a').filter((_, el) => norm($(el).text()) === 'Harbor Crew');
  assert.equal(foot.length, 1);
  assert.ok(foot.attr('href') === '/harbor-crew/' || foot.attr('href') === '#main');
});

test('harbor-crew: the badge, with alt text, and the images all exist', () => {
  const img = $('[data-harbor-crew-badge] img');
  assert.equal(img.length, 1);
  assert.equal(img.attr('src'), PATCH_IMG);
  assert.match(img.attr('alt'), /Harbor Crew/);
  assert.match(img.attr('alt'), /lighthouse/);
  $('[data-harbor-crew] img').each((_, el) => {
    assert.ok($(el).attr('alt').length > 20, 'alt text');
    assert.ok(existsSync(path.join(root, $(el).attr('src'))), `${$(el).attr('src')} exists`);
  });
  assert.equal($('[data-harbor-crew-gallery] figure').length, SHIRTS.length);
  assert.equal(SHIRTS.length, 8);
});

test('harbor-crew: the story walks the patch and says we rally around it', () => {
  const text = visible();
  assert.equal($('[data-harbor-crew-symbols] li').length, 6);
  for (const word of ['flag', 'anchor', 'lighthouse', 'signal waves', 'rope', 'ribbon']) {
    assert.match($('[data-harbor-crew-symbols]').text().toLowerCase(), new RegExp(word));
  }
  assert.match(text, /We rally around this shield\. It’s what we live for/);
});

test('harbor-crew: shirts are about $25, by note with size and color; no checkout', () => {
  const text = visible();
  assert.match(text, /Harbor Crew shirts with the patch are about \$25\. Want one\? Send a note to harbor@keelwisetrading\.com with your shirt size and color\./);
  assert.doesNotMatch(text, /\$25 or less/);
  assert.deepEqual(SIZES, ['Small', 'Medium', 'Large', 'XL', '2XL', '3XL']);
  assert.match(text, /Sizes: Small, Medium, Large, XL, 2XL, 3XL\./);
  assert.match(text, /Colors: Green, Blue, Gray, Black, White, Khaki, Red, Pink\./);
  assert.match(text, /Include your name in a note for a matching name tag\./);
  assert.equal($('[data-harbor-crew] a[href^="mailto:"]').length, 0, 'no mailto until the mailbox is confirmed');
  const note = $('[data-harbor-crew] [data-harbor-crew-note]');
  assert.equal(note.length, 1);
  assert.equal(note.attr('href'), '#contact');
  assert.equal(norm(note.text()), 'Write to us');
  assert.equal($('#contact').length, 1, 'the contact anchor is on the page');
  assert.equal($('[data-harbor-crew] form, [data-harbor-crew] input, [data-harbor-crew] button').length, 0, 'no checkout or form');
  assert.doesNotMatch(text, /\b(buy now|add to cart|checkout|pay now)\b/i);
});

test('harbor-crew: seven crew by title and first name, introduced as AI crew alongside Noal', () => {
  const cards = $('[data-crew-member]');
  assert.equal(cards.length, 7);
  assert.deepEqual(cards.map((_, el) => $(el).attr('data-crew-member')).get(), CREW.map((c) => c.id));
  assert.deepEqual(
    cards.map((_, el) => norm($(el).find('h3').first().text())).get(),
    ['Cmdr. Noal', 'Chief Bubba', 'Lt. Dan', 'Ensign Gump', 'Ms. Chocolate', 'Ms. Jenny', 'Ensign Forrest'],
    'each crew member is shown with the public title and first name, no last names',
  );
  assert.match(norm($('[data-crew-member="noal"] h3').text()), /Noal/);
  assert.doesNotMatch(norm($('[data-crew-member="noal"] h3').text()), /Cmdr\. noal/);
  const text = visible();
  assert.match(text, /Noal and a crew of AI assistants/);
  assert.doesNotMatch(text, /\b(CDR|MAJ|1LT|2LT|WO1|Shrimp)\b/);
  for (const name of ['Rechtman', 'Rini', 'Sean']) {
    assert.doesNotMatch(html, new RegExp(`\\b${name}\\b`, 'i'), `no ${name}`);
  }
});

test('harbor-crew: no results claims, tickers, or banned names', () => {
  const text = visible();
  for (const [re, label] of [
    [/\b(IBKR?|Interactive Brokers)\b/, 'broker initials'],
    [/\b(Vercel|Redis|Upstash)\b/i, 'infra names'],
    [/Chrome Remote Desktop/i, 'remote desktop'],
    [/\b(profit|profits|guaranteed|you’ll make|you will make)\b/i, 'results claim'],
    [/\bpaper\b/i, 'paper'],
    [/\b(SPY|QQQ|IWM|AAPL|TSLA|NVDA|MSFT)\b/, 'tickers'],
  ]) {
    assert.doesNotMatch(text, re, label);
  }
  assert.equal((text.match(/\$\d/g) || []).length, 1, 'the only dollar figure is the shirt price');
});
