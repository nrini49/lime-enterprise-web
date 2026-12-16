/**
 * Meet the Crew page at /crew/. First names and public ranks only.
 * The private secretary is not listed. Contact goes to harborcrew@.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = 'crew/index.html';
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const html = readFileSync(path.join(root, file), 'utf8');
const $ = cheerio.load(html);
const visible = () => {
  const clone = cheerio.load(html);
  clone('script, style, .sr-only').remove();
  return norm(clone('body').text());
};

const CREW = [
  ['noal', 'Cmdr. Noal', 'Commander'],
  ['bubba', 'Chief Bubba', 'Major, second in command'],
  ['dan', 'Lt. Dan', 'First Lieutenant, sales and marketing'],
  ['gump', 'Ensign Gump', 'Second Lieutenant, communications'],
  ['chocolate', 'Ms. Chocolate', 'Warrant Officer, technical'],
  ['jenny', 'Ms. Jenny', 'Business Manager'],
  ['forrest', 'Ensign Forrest', 'Seaman, logs and follow-ups'],
];

test('crew: built, indexable, in the menu and the footer', () => {
  assert.ok(existsSync(path.join(root, file)));
  assert.equal($('[data-crew-page]').length, 1);
  assert.equal($('meta[name="robots"]').attr('content'), 'index, follow');
  assert.equal($('h1').length, 1);
  assert.equal(norm($('h1').text()), 'Meet the Crew');
  const labels = $('.masthead__nav a')
    .map((_, el) => ({ text: norm($(el).text()), href: $(el).attr('href'), current: $(el).attr('aria-current') || null }))
    .get();
  const crew = labels.find((l) => l.text === 'Crew');
  assert.ok(crew, 'Crew is in the masthead menu');
  assert.deepEqual([crew.href, crew.current], ['#main', 'page']);
  const footer = $('footer .foot__support a')
    .map((_, el) => ({ text: norm($(el).text()), href: $(el).attr('href') }))
    .get();
  const footCrew = footer.find((l) => l.text === 'Crew');
  assert.ok(footCrew, 'Crew is in the footer');
  assert.ok(footCrew.href === '/crew/' || footCrew.href === '#main');
});

test('crew: the approved intros, with the two agreed edits', () => {
  const text = visible();
  assert.match(text, /Meet the crew behind LIME Signalworks/);
  assert.match(text, /Keelwise Trading is Noal and a stunning crew of AI assistants that work 24\/7\./);
  assert.match(text, /Each individual has one job and does it well, so you always get a quick, friendly answer from someone who knows the subject\. Write to harbor@keelwisetrading\.com\./);
  assert.doesNotMatch(text, /Rest your cursor here|Tap to see what each one does/);
  assert.equal($('#the-crew-title').text(), 'Harbor Crew');
  assert.doesNotMatch(text, /he trained/);
  assert.match(text, /The Keelwise Trading server is the lighthouse at the center/);
  assert.match(text, /You’re at the helm, and the crew keeps its light burning/);
  assert.match(text, /Write to harbor@keelwisetrading\.com/);
  assert.match(text, /A real answer comes back fast, warmly, from the crew member who knows it best/);
  assert.equal($('a[href="mailto:harbor@keelwisetrading.com"]').length, 2);
  assert.doesNotMatch(text, /contact@limesignalworks\.com/);
  assert.doesNotMatch($('.crew__close').text().replaceAll('harbor@keelwisetrading.com', ''), /keelwisetrading\.com/i); // Dec 16, 2026: the support address is now harbor@keelwisetrading.com
  assert.doesNotMatch(html, /Notes for Dan|Owner\/builder|intros-draft/);
});

test('crew: seven public crew members, first names only, no private secretary', () => {
  const cards = $('[data-crew-member]');
  assert.equal(cards.length, 7);
  const ids = cards.map((_, el) => $(el).attr('data-crew-member')).get();
  assert.deepEqual(ids, CREW.map((c) => c[0]));
  for (const [id, name, rank] of CREW) {
    const card = $(`[data-crew-member="${id}"]`);
    assert.equal(norm(card.find('h2').text()), name);
    assert.equal(norm(card.find('.crew-card__rank').text()), rank);
    const img = card.find('img.crew-card__patch');
    assert.equal(img.length, 1);
    const src = img.attr('src').split('?')[0];
    assert.ok(src.startsWith('/assets/img/crew/'));
    assert.ok(existsSync(path.join(root, src)), `${src} exists`);
  }
  const text = visible();
  assert.doesNotMatch(text, /Shrimp/);
  for (const name of ['Rechtman', 'Sean', 'Rini']) {
    assert.doesNotMatch(text, new RegExp(`\\b${name}\\b`, 'i'), `must not use last name ${name}`);
    assert.doesNotMatch(html, new RegExp(`\\b${name}\\b`, 'i'), `must not use last name ${name} in markup`);
  }
});

test('crew: no results claims, tickers, or forbidden wording', () => {
  const text = visible();
  for (const [re, label] of [
    [/\bcoming soon\b/i, 'coming soon'],
    [/\b(IBKR?|Interactive Brokers)\b/, 'broker initials'],
    [/\b(Vercel|Redis|Upstash)\b/i, 'infra names'],
    [/\b(profit|guaranteed returns?|you’ll make|you will make)\b/i, 'results claim'],
  ]) {
    assert.doesNotMatch(text, re, label);
  }
  // Common equity tickers must not appear as standalone words.
  for (const ticker of ['SPY', 'QQQ', 'AAPL', 'TSLA', 'NVDA', 'MSFT']) {
    assert.doesNotMatch(text, new RegExp(`\\b${ticker}\\b`), ticker);
  }
});
