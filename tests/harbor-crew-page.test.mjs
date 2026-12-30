/**
 * Public Harbor Crew page at /harbor-crew/: patch story, the crew (titles and first names, no last names),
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

test('harbor-crew: built, indexable, in the main menu with itself current', () => {
  assert.ok(existsSync(path.join(root, PAGE_FILE)));
  assert.equal($('[data-harbor-crew]').length, 1);
  assert.equal($('meta[name="robots"]').attr('content'), 'index, follow');
  assert.equal($('link[rel="canonical"]').attr('href'), `https://www.limesignalworks.com${PAGE_PATH}`);
  assert.equal($('h1').length, 1);
  assert.equal(norm($('h1').text()), PAGE_H1);
  const link = $('.masthead__nav a').filter((_, el) => norm($(el).text()) === 'Harbor Crew');
  assert.equal(link.length, 1);
  assert.deepEqual([link.attr('href'), link.attr('aria-current')], ['#main', 'page']);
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

/* ---------- Hover panel, picture sizing, and image fixes (2026-12-03) ---------- */
const css = readFileSync(path.join(root, 'assets/css/site.css'), 'utf8');

function jpegSize(file) {
  const b = readFileSync(file);
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i += 1; continue; }
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error('no JPEG size');
}

test('harbor-crew: Meet the crew is one hover panel that shows every name when closed', () => {
  const panel = $('[data-harbor-crew-panel]');
  assert.equal(panel.length, 1);
  assert.ok(panel.hasClass('hover-panel'), 'uses the shared hover-panel class');
  assert.equal(panel.children('.hover-panel__heading').length, 1);
  assert.equal(panel.children('.hover-panel__body').length, 1);
  assert.equal(panel.children('.hover-panel__body').children().length, 1, 'one wrapper inside the body, so it collapses cleanly');
  const head = panel.children('.hover-panel__heading');
  const names = head.find('[data-harbor-crew-names] li').map((_, el) => norm($(el).text())).get();
  assert.deepEqual(names, CREW.map((c) => c.name), 'every name is in the always-visible heading');
  assert.equal(head.find('h2').length, 1);
  assert.match(norm(head.text()), /Noal and a crew of AI assistants/);
  // The details live in the body, which is collapsed by CSS but kept in the page.
  const body = norm(panel.children('.hover-panel__body').text());
  assert.equal(panel.find('.hover-panel__body [data-crew-member]').length, CREW.length);
  for (const m of CREW) {
    assert.ok(body.includes(m.role), `${m.name}'s role is in the page`);
    assert.ok(body.includes(m.bio), `${m.name}'s details are in the page`);
  }
  assert.equal($('[data-harbor-crew] details, [data-harbor-crew] summary').length, 0, 'no caret-style disclosure');
  assert.doesNotMatch(panel.text(), /[▸▾▶▼›⌄↓→]/, 'no arrows or carets in the text');
});

test('harbor-crew: the shared hover-panel files are present, and the page loads them once', () => {
  const sharedCss = readFileSync(path.join(root, 'assets/css/hover-panel.css'), 'utf8');
  const sharedJs = readFileSync(path.join(root, 'assets/js/hover-panel.js'), 'utf8');
  assert.match(sharedCss, /grid-template-rows:\s*minmax\(0,\s*0fr\)/, 'collapsed by default');
  assert.match(sharedCss, /grid-auto-rows:\s*0/, 'every row collapses, not just the first');
  assert.match(sharedCss, /grid-template-rows:\s*minmax\(0,\s*1fr\)/, 'open state shows every child');
  assert.match(sharedCss, /\.hover-panel:hover > \.hover-panel__body/);
  assert.match(sharedCss, /\.hover-panel:focus-within > \.hover-panel__body/);
  assert.match(sharedCss, /\.hover-panel\.is-open > \.hover-panel__body/);
  assert.match(sharedCss, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(sharedCss, /::(before|after)/, 'no caret or arrow');
  assert.match(sharedJs, /is-open/);
  assert.match(sharedJs, /hover: hover/);
  // The site template loads both files on every page; the page adds no loader of its own, so nothing loads twice.
  assert.equal($('[data-harbor-crew] script, [data-harbor-crew] link').length, 0, 'the page body adds no loader of its own');
  assert.equal($('link[href="/assets/css/hover-panel.css"]').length, 1, 'stylesheet loads once');
  assert.equal($('script[src="/assets/js/hover-panel.js"]').length, 1, 'script loads once');
  assert.equal($('script').filter((_, el) => /hover-panel\.js/.test($(el).text())).length, 0, 'no document.write loader');
  assert.ok(existsSync(path.join(root, 'assets/js/hover-panel.js')));
});

test('harbor-crew: the patch picture matches its file, and is sized to the text, never past it', () => {
  const img = $('[data-harbor-crew-badge] img');
  const file = path.join(root, img.attr('src'));
  const { width, height } = jpegSize(file);
  assert.deepEqual([Number(img.attr('width')), Number(img.attr('height'))], [width, height]);
  assert.match(css, /\.hc-patch\s*{[^}]*aspect-ratio:\s*630 \/ 917/);
  assert.match(css, /\.hc-patch\s*{[^}]*align-self:\s*stretch/);
  assert.match(css, /\.hc-patch\s*{[^}]*max-height:\s*29\.1rem/);
  assert.ok(Math.abs(width / height - 630 / 917) < 0.002, 'the picture keeps the 630 x 917 shape the CSS expects');
});

test('harbor-crew: shirt pictures keep their size', () => {
  for (const s of SHIRTS) {
    const { width, height } = jpegSize(path.join(root, s.src));
    assert.deepEqual([width, height], [560, 747], s.id);
  }
});

test('harbor-crew: panel copy never carries a last name or an unapproved rank', () => {
  const panelText = norm($('[data-harbor-crew-panel]').text());
  for (const name of ['Rechtman', 'Rini', 'Sean']) assert.doesNotMatch(panelText, new RegExp(name, 'i'));
  // Approved public titles (2026-12-05): Cmdr., Chief, Lt., Ensign, Ms. Ban other ranks.
  assert.doesNotMatch(panelText, /\b(CDR|MAJ|1LT|2LT|WO1|SN|PO3|SA|Captain|Commander|Major|Lieutenant)\b/);
});
