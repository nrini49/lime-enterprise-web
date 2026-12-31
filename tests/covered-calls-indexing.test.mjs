import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');
const slug = 'options-covered-calls-time-farming';
const old = 'don-singletary-options-covered-calls-time-farming';

test('covered calls: the renamed post, blog index and sitemap agree', () => {
  const post = read('blog/' + slug + '/index.html');
  const index = read('blog/index.html');
  const sitemap = read('sitemap.xml');
  assert.ok(post.includes('https://www.limesignalworks.com/blog/' + slug + '/'));
  assert.equal(fs.existsSync(new URL('blog/' + old + '/index.html', root)), false);
  assert.ok(index.includes('href="/blog/' + slug + '/"'));
  assert.equal(index.includes(old), false);
  assert.ok(sitemap.includes('<loc>https://www.limesignalworks.com/blog/' + slug + '/</loc>'));
  assert.equal(sitemap.includes(old), false);
  const article = post.slice(post.indexOf('<article'), post.indexOf('</article>'));
  const start = index.indexOf('data-blog-entry="' + slug + '"');
  assert.ok(start >= 0);
  const card = index.slice(start, index.indexOf('</li>', start));
  assert.doesNotMatch(post, /singletary/i);
  assert.doesNotMatch(card, /singletary/i);
  assert.doesNotMatch(article, /\bpractice\b|\b(?:he|his|him)\b|—|institutional|crowd/i);
  assert.ok(article.includes('Demo / Simulated accounts'));
});

test('sitemap: Harbor Now for December 28, 29 and 30, 2026 is listed', () => {
  const sitemap = read('sitemap.xml');
  for (const d of ['28', '29', '30']) {
    assert.ok(sitemap.includes('<loc>https://www.limesignalworks.com/harbor-now/2026-12-' + d + '/</loc>'));
  }
});
