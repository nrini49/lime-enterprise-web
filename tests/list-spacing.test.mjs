import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(path.join(root, 'assets/css/site.css'), 'utf8');
const skipFour = ':not(:has(> li:nth-child(4):last-child))';

describe('list spacing', () => {
  test('content lists skip exactly four items, and list-groups-of-3 does too', () => {
    assert.match(css, /main :is\(ul, ol\).*:not\(:has\(> li:nth-child\(4\):last-child\)\) > li:nth-child\(3n\):not\(:last-child\)/);
    assert.match(css, /\.list-groups-of-3:not\(:has\(> li:nth-child\(4\):last-child\)\) > li:nth-child\(3n\):not\(:last-child\)/);
    assert.match(css, /margin-bottom:\s*1\.1em/);
    // The opt-in class must not apply the gap on a bare 4-item list.
    const bare = css.match(/\.list-groups-of-3\s*>\s*li:nth-child\(3n\)/);
    assert.equal(bare, null, 'list-groups-of-3 must exclude lists of exactly four');
    assert.ok(css.includes(skipFour));
  });

  test('layout lists and list-tight are excluded from the default rule', () => {
    const start = css.indexOf('main :is(ul, ol)');
    assert.notEqual(start, -1);
    const block = css.slice(start, css.indexOf('{', start));
    for (const cls of [
      'list-tight',
      'hooks',
      'video-cards',
      'vgrid',
      'cards',
      'btn-row',
      'stages',
      'gallery',
      'ww-cards',
      'hero-chips',
      'hc-names',
      'blog-strip__list',
      'blog-list',
      'hn-arch',
      'landing__more',
    ]) {
      assert.ok(block.includes(`:not(.${cls})`), `default rule excludes .${cls}`);
    }
  });

  test('FAQ question groups use the same five-or-more, skip-four rule', () => {
    assert.match(
      css,
      /\.faq-questions:not\(:has\(> \.faq-item:nth-child\(4\):last-child\)\) > \.faq-item:nth-child\(3n\):not\(:last-child\)/,
    );
    assert.match(
      css,
      /\.faq:not\(:has\(> \.faq__item:nth-child\(4\):last-child\)\) > \.faq__item:nth-child\(3n\):not\(:last-child\)/,
    );
  });

  test('the Harbor Crew patch symbols list is included in the default content-list rule', () => {
    const start = css.indexOf('main :is(ul, ol)');
    const block = css.slice(start, css.indexOf('{', start));
    assert.ok(!block.includes(':not(.hc-symbols)'), '.hc-symbols must get the every-third gap');
  });
});
