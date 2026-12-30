import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOG_TITLE_RENAMES, renameBlogTitles } from '../scripts/harbor-rewrite-public.mjs';

test('Harbor Now blog strip uses the renamed Keelwise blog titles', () => {
  for (const [from, to] of BLOG_TITLE_RENAMES) {
    assert.equal(renameBlogTitles(`<a><span>${from}</span></a>`), `<a><span>${to}</span></a>`);
    assert.doesNotMatch(to, /crowd|institutional|smart money/i);
  }
});
