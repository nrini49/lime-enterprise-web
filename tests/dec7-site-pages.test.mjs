import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import * as cheerio from 'cheerio';

// Noal, 2026-12-08 (videos): the word Rosie is not on the website anywhere, so the 2026-12-07 in-house line under the videos is deleted.
// Noal, 2026-12-07 (panels): collapsed by default, open on cursor hover (tap on phones), no carets.
// Noal, 2026-12-07 (change 20): "if you see the words Keelwise standing alone, ensure you add the word Trading to it".
const load = (rel) => cheerio.load(readFileSync(new URL('../' + rel, import.meta.url), 'utf8'));
const norm = (s) => s.replace(/\s+/g, ' ').trim();

test('videos: no in-house line under the videos on Home, How Keelwise Trading Works, the blog index, the blog posts and the video pages', () => {
  const pages = ['index.html', 'how-keelwise-trading-works/index.html', 'blog/index.html', 'what-youll-need/index.html', 'meet-the-kw-alerts/index.html'];
  for (const d of readdirSync(new URL('../blog/', import.meta.url))) {
    if (statSync(new URL('../blog/' + d, import.meta.url)).isDirectory()) pages.push('blog/' + d + '/index.html');
  }
  for (const rel of pages) {
    const $ = load(rel);
    assert.equal($('[data-video-note], .page-video__note').length, 0, rel + ' has no note under the videos');
    assert.doesNotMatch(norm($.root().text()), /in-house we often refer|for brevity/i, rel);
  }
  // The videos themselves are still there.
  assert.ok(load('index.html')('ul.video-cards').length >= 1, 'Home still shows its video cards');
  assert.ok(load('how-keelwise-trading-works/index.html')('ul.video-cards').length >= 1, 'How Keelwise Trading Works still shows its video cards');
});

test('help: the five questions are hover panels, collapsed by default, with no carets', () => {
  const $ = load('help/index.html');
  const items = $('#faq .faq-questions > .faq-item');
  assert.equal(items.length, 5);
  items.each((_, el) => {
    const it = $(el);
    assert.ok(it.hasClass('hover-panel'), 'each question is a hover panel');
    assert.equal(it.find('> .hover-panel__heading').length, 1);
    assert.equal(it.find('> .hover-panel__heading > *').length, 1, 'the heading shows only the question');
    assert.ok(it.find('> .hover-panel__heading h3').text().trim().endsWith('?'));
    assert.ok(it.find('> .hover-panel__body').text().trim().length > 0, 'the answer sits in the panel body');
    assert.equal(it.find('details, summary, svg, [class*="caret"], [class*="chevron"]').length, 0, 'no carets');
  });
  assert.match($('head').html(), /hover-panel\.css/);
  assert.match($('body').html(), /hover-panel\.js/);
});

test('keelwise-trading-demo: every panel starts closed and opens on hover; no carets show', () => {
  const html = readFileSync(new URL('../keelwise-trading-demo/index.html', import.meta.url), 'utf8');
  const $ = cheerio.load(html);
  assert.equal($('details.panel').length, 16);
  assert.equal($('details[open]').length, 0, 'every panel starts collapsed');
  assert.match(html, /details\.panel:hover > \.panel-body/);
  assert.match(html, /svg\.chev,\.chev\{display:none !important\}/);
});

test('keelwise-trading-demo-schwab: no Keelwise standing alone (the web address is a link label, not a name)', () => {
  const $ = load('keelwise-trading-demo-schwab/index.html');
  $('script,style').remove();
  const text = norm($.root().text()).replace(/KeelwiseTrading\.com/gi, '');
  assert.doesNotMatch(text, /Keelwise(?! Trading)/);
  assert.equal(norm($('.brand h1').text()), 'The Keelwise Trading server');
  assert.equal(norm($('.notes-to-operators-note').text()), 'Keelwise Trading: everything connected, everything on purpose, all of it for the operator.');
});

test('crew: the crew page is one hover panel with the names showing and the cards inside', () => {
  const $ = load('crew/index.html');
  const panel = $('[data-crew-panel].hover-panel');
  assert.equal(panel.length, 1);
  assert.equal(panel.find('> .hover-panel__heading [data-crew-names] li').length, 7);
  assert.equal(panel.find('> .hover-panel__body .crew-card').length, 7, 'every card is inside the panel body');
  assert.equal($('.crew-card').length, 7);
  assert.equal(panel.find('[class*="caret"], [class*="chevron"]').length, 0);
});

test('harbor-crew: the crew sits in a hover panel with the names showing', () => {
  const $ = load('harbor-crew/index.html');
  const panel = $('[data-harbor-crew-panel].hover-panel');
  assert.equal(panel.length, 1);
  assert.equal(panel.find('> .hover-panel__heading [data-harbor-crew-names] li').length, 7);
  assert.equal(panel.find('> .hover-panel__body .hc-card').length, 7);
  assert.equal($('.hc-card').length, 7);
});

test('home: the "All for you" and "Honest" cards sit inside one hover panel', () => {
  const $ = load('index.html');
  const panel = $('.ww-cards-panel.hover-panel');
  assert.equal(panel.length, 1);
  assert.equal(panel.find('> .hover-panel__body .ww-card').length, $('.ww-card').length);
  assert.ok(panel.find('> .hover-panel__heading').text().trim().length > 0);
});
