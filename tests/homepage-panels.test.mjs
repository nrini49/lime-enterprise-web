import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as cheerio from 'cheerio';

const $ = cheerio.load(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));

test('home: the "All for you" and "Honest" cards sit inside one hover panel', () => {
  const panel = $('.ww-cards-panel.hover-panel');
  assert.equal(panel.length, 1, 'one outer panel');
  assert.ok(panel.find('> .hover-panel__heading').text().trim().length > 0, 'panel has a visible heading');
  const cards = panel.find('> .hover-panel__body .ww-card');
  assert.equal(cards.length, $('.ww-card').length, 'every card is inside the panel');
  assert.ok(cards.length >= 2);
  assert.equal(panel.find('[class*="caret"], [class*="chevron"]').length, 0, 'no carets');
});

test('how-rosie-works: the rules list sits in a hover panel with a pause after every third rule', () => {
  const list = cheerio.load(readFileSync(new URL('../how-rosie-works/index.html', import.meta.url), 'utf8'))('#rules .hover-panel > .hover-panel__body ol.rules-full');
  assert.equal(list.length, 1);
  assert.ok(list.hasClass('list-groups-of-3'));
});

test('blog: each post card opens its full post in place, inside a hover panel', () => {
  const b = cheerio.load(readFileSync(new URL('../blog/index.html', import.meta.url), 'utf8'));
  const cards = b('[data-blog-entry]');
  assert.ok(cards.length >= 1);
  cards.each((_, el) => {
    const c = b(el);
    const panel = c.find('> .hover-panel.blog-card-panel');
    assert.equal(panel.length, 1, 'card is a hover panel');
    assert.ok(panel.find('> .hover-panel__heading h3').text().trim(), 'title visible');
    assert.ok(panel.find('> .hover-panel__heading p').last().text().trim(), 'one sentence visible');
    assert.ok(panel.find('> .hover-panel__body [data-blog-card-body]').text().trim().length > 80, 'full post is in the card');
  });
});

test('hover panels: our panels stay open until hover-panel.js runs (hover-panel--wait-js)', () => {
  const pages = { 'index.html': '.ww-cards-panel', 'how-rosie-works/index.html': '#rules .hover-panel', 'blog/index.html': '.blog-card-panel' };
  for (const [page, sel] of Object.entries(pages)) {
    const html = readFileSync(new URL(`../${page}`, import.meta.url), 'utf8');
    const p = cheerio.load(html);
    assert.ok(p(sel).length >= 1, `${page}: panel present`);
    p(sel).each((_, el) => assert.ok(p(el).hasClass('hover-panel--wait-js'), `${page}: ${sel} waits for the script`));
    assert.ok(!/<html[^>]*hover-panel-ready/.test(html), `${page}: the ready class is never in the served markup`);
    assert.ok(html.includes('/assets/js/hover-panel.js') && html.includes('/assets/css/hover-panel.css'), `${page}: loads both hover files`);
    assert.equal(p(sel).find('[inert]').length, 0, `${page}: nothing inert in static markup`);
  }
  const css = readFileSync(new URL('../assets/css/hover-panel.css', import.meta.url), 'utf8');
  assert.ok(/@media \(hover: hover\) and \(pointer: fine\)/.test(css), 'hover opens only on mouse devices');
  assert.ok(!/caret|chevron/i.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'no carets');
  const js = readFileSync(new URL('../assets/js/hover-panel.js', import.meta.url), 'utf8');
  assert.ok(/addEventListener\('click'/.test(js) && js.includes('fineHover()'), 'a tap toggles on touch screens');
  if (css.includes('hover-panel--wait-js')) {
    assert.ok(js.includes("classList.add('hover-panel-ready')"), 'the script marks itself ready');
  }
});

test('blog: opening a card stays on /blog/ and only one card opens at a time', () => {
  const b = cheerio.load(readFileSync(new URL('../blog/index.html', import.meta.url), 'utf8'));
  b('[data-blog-entry] > .hover-panel > .hover-panel__heading').each((_, el) => {
    assert.equal(b(el).find('a').length, 0, 'the card heading has no link to another page');
  });
  assert.equal(b('[data-blog-posts][data-hover-panel-single]').length, 1, 'blog list is a one-open-at-a-time group');
  const js = readFileSync(new URL('../assets/js/hover-panel.js', import.meta.url), 'utf8');
  assert.ok(js.includes('data-hover-panel-single'), 'the script closes the other cards in the group');
});
