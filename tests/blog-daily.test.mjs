/**
 * Daily blog (2026-11-29): reviewed markdown posts become /blog/<slug>/ pages through
 * scripts/publish-blog.mjs. Checks the post parser, the copy rules, the review gate,
 * and every published daily post's page and index entry.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import {
  postFromMarkdown,
  markdownToBlocks,
  renderBody,
  copyProblems,
  insertPost,
  reviewVerdict,
} from '../src/blog-post.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const blog = JSON.parse(readFileSync(path.join(root, 'data/blog.json'), 'utf8'));
const load = (f) => cheerio.load(readFileSync(path.join(root, f), 'utf8'));
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

const SAMPLE = `---
title: Why rules beat gut feel
date: 2026-11-30
summary: A written rule does the same thing on a calm day and a wild one.
slug: why-rules-beat-gut-feel
---
Gut feel changes with the **news**. A rule does not.

## What a rule gives you

- the same stop every time
- a size you chose *before* the open

Read [How Rosie Works](/how-keelwise-trading-works/) or the [SEC's investor page](https://www.investor.gov/).

> Plan the trade, then trade the plan.
`;

test('blog-daily: a front-matter post becomes a data/blog.json entry with its own page url', () => {
  const p = postFromMarkdown(SAMPLE);
  assert.equal(p.id, 'why-rules-beat-gut-feel');
  assert.equal(p.url, '/blog/why-rules-beat-gut-feel/');
  assert.equal(p.page, true);
  assert.equal(p.pinned, false);
  assert.equal(p.author, 'LIME Signalworks');
  assert.deepEqual(p.body[1], { h2: 'What a rule gives you' });
  assert.deepEqual(p.body[2], { ul: ['the same stop every time', 'a size you chose *before* the open'] });
  assert.deepEqual(p.body[4], { quote: 'Plan the trade, then trade the plan.' });
});

test('blog-daily: markdown is escaped, own links stay in the window, outside links open a new one', () => {
  const html = renderBody(markdownToBlocks('Hi <script>x</script> **bold** [a](/blog/) [b](https://example.com) [c](javascript:alert(1))'));
  assert.ok(!html.includes('<script>'));
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /<a href="\/blog\/">a<\/a>/);
  assert.match(html, /<a href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer">b<\/a>/);
  assert.ok(!html.includes('javascript:'));
});

test('blog-daily: copy rules refuse promises, unfinished-product wording and the private indicator name', () => {
  for (const bad of [
    'Rosie is in beta',
    'More brokers coming soon',
    'This is still in development',
    'We are testing it',
    'not yet available',
    'Color Weather turns green',
    'guaranteed returns',
    'a risk-free way to trade',
    'you cannot lose',
    'account 123456789',
  ]) {
    assert.ok(copyProblems(bad).length > 0, `refused: ${bad}`);
  }
  assert.deepEqual(copyProblems('Rules beat gut feel. Backtesting history is one input. Write to contact@limesignalworks.com.'), []);
  assert.throws(() => postFromMarkdown(SAMPLE.replace('Gut feel', 'Guaranteed gut feel')), /copy rule/);
  assert.throws(() => postFromMarkdown(SAMPLE.replace('slug: why-rules-beat-gut-feel', 'slug: Why Rules')), /slug/);
  assert.throws(() => postFromMarkdown('no front matter'), /front-matter/);
});

test('blog-daily: only a first line of APPROVED publishes', () => {
  assert.equal(reviewVerdict('APPROVED\nfacts check out'), 'APPROVED');
  assert.equal(reviewVerdict('# APPROVED'), 'APPROVED');
  assert.equal(reviewVerdict('**CHANGES NEEDED**\nfix the stop wording'), 'CHANGES NEEDED');
  assert.equal(reviewVerdict('NOT APPROVED'), 'UNKNOWN');
  assert.equal(reviewVerdict('Looks fine\nAPPROVED'), 'UNKNOWN');
});

test('blog-daily: a new post goes newest first under any pinned post, and a slug publishes once', () => {
  const posts = [
    { id: 'pin', date: '2026-11-22', pinned: true },
    { id: 'old', date: '2026-11-30' },
  ];
  const out = insertPost(posts, { id: 'new', date: '2026-12-01' });
  assert.deepEqual(out.map((p) => p.id), ['pin', 'new', 'old']);
  assert.throws(() => insertPost(out, { id: 'new', date: '2026-12-02' }), /already published/);
});

test('blog-daily: every daily post has its own page, an index entry, the risk note and no comment box', () => {
  const index = load('blog/index.html');
  const daily = blog.posts.filter((p) => p.page);
  for (const p of daily) {
    const file = `blog/${p.id}/index.html`;
    assert.ok(existsSync(path.join(root, file)), `${file} is built`);
    const $ = load(file);
    assert.equal($('h1').length, 1);
    assert.equal($('h1').text().trim(), p.title);
    assert.equal($('title').text().trim(), `${p.title} — LIME Signalworks Blog`);
    assert.equal($('[data-risk-note]').length, 1);
    assert.equal($('[data-comments]').length, 0, 'daily posts do not take comments');
    assert.equal($('a[data-all-posts][href="/blog/"]').length, 1);
    assert.equal(index(`[data-blog-entry="${p.id}"] h3 a[href="/blog/${p.id}/"]`).length, 1, 'index title links to the post once');
    assert.deepEqual(copyProblems($('main').text()), [], `${file} keeps the copy rules`);
  }
  const ids = blog.posts.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'post ids are unique');
  const comments = JSON.parse(readFileSync(path.join(root, 'comments-api/posts.json'), 'utf8')).posts;
  for (const p of daily) {
    if (p.pinned) assert.ok(comments.includes(p.id), `${p.id} keeps comments on the blog index`);
    else assert.ok(!comments.includes(p.id));
  }
});

test('blog-daily: non-pinned posts are stored newest first', () => {
  const dates = blog.posts.filter((p) => !p.pinned).map((p) => p.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test('blog: every full post shows The Steady Hand at the top and At the Helm at the bottom', () => {
  const titleOf = ($, el) =>
    norm($(el).find('.video-card__title').clone().find('.sr-only').remove().end().text());
  const check = ($, where) => {
    const top = $('[data-blog-video="blog-top"] a.video-card');
    const bottom = $('[data-blog-video="blog-bottom"] a.video-card');
    assert.equal(top.length, 1, `${where}: one Steady Hand card at the top`);
    assert.equal(bottom.length, 1, `${where}: one At the Helm card at the bottom`);
    assert.equal(top.attr('data-video'), 'G7WIsoKyC1E');
    assert.equal(bottom.attr('data-video'), 'pBUAwrPCVLQ');
    assert.equal(titleOf($, top), 'The Steady Hand');
    assert.equal(titleOf($, bottom), 'At the Helm');
    assert.equal(top.attr('href'), 'https://www.youtube.com/watch?v=G7WIsoKyC1E');
    assert.equal(bottom.attr('href'), 'https://www.youtube.com/watch?v=pBUAwrPCVLQ');
    assert.equal(top.attr('target'), '_blank');
    assert.equal(bottom.attr('target'), '_blank');
    assert.match(top.find('img').attr('src'), /\/assets\/img\/video\/G7WIsoKyC1E\.jpg$/);
    const topEl = $('[data-blog-video="blog-top"]').get(0);
    const bottomEl = $('[data-blog-video="blog-bottom"]').get(0);
    const bodyEl = $('article .blog-post__title').get(0);
    assert.ok(topEl && bottomEl && bodyEl, `${where}: title and both video slots exist`);
    const all = $('[data-blog-video], article .blog-post__title').toArray();
    assert.ok(all.indexOf(topEl) < all.indexOf(bodyEl) || all.indexOf(topEl) < all.indexOf(bottomEl), `${where}: top video precedes the bottom video`);
    assert.ok($('[data-blog-video="blog-top"]').nextAll('[data-blog-video="blog-bottom"]').length === 1, `${where}: the bottom card follows the top card`);
  };
  // The pinned post is shown in full on the Blog index.
  for (const p of blog.posts.filter((x) => x.body && !x.page)) {
    const page = load('blog/index.html');
    const article = page(`[data-blog-post="${p.id}"]`);
    check(cheerio.load(`<div>${article.html()}</div>`), `blog index #${p.id}`);
  }
  // Daily posts, including every future post published through scripts/publish-blog.mjs.
  for (const p of blog.posts.filter((x) => x.page)) {
    check(load(`blog/${p.id}/index.html`), `/blog/${p.id}/`);
  }
  // Index teasers for daily posts do not repeat the cards.
  const index = load('blog/index.html');
  for (const p of blog.posts.filter((x) => x.page)) {
    assert.equal(index(`[data-blog-entry="${p.id}"] [data-blog-video]`).length, 0, `teaser for ${p.id} has no video cards`);
  }
});

test('blog-daily: the risk-modes post uses Noal’s cash-only levels, not a cash-only-for-stocks promise', () => {
  const post = blog.posts.find((p) => p.id === 'rosie-risk-modes');
  assert.ok(post, 'the risk-modes post is in data/blog.json');
  const levels = 'Forex and futures use margin. Suggested amounts are about $3,000 for forex and $5,000 for futures. You decide what to use, when, and how much.';
  const hay = [post.summary, ...(post.body || []).filter((b) => typeof b === 'string')].join(' ');
  assert.match(hay, new RegExp(levels.replace(/\$/g, '\\$')));
  assert.doesNotMatch(hay, /cash only for stocks/i);
  assert.doesNotMatch(hay, /For stocks, she starts with cash only/);
  assert.doesNotMatch(hay, /It comes later, once your account is ready for it/);
  const page = load('blog/rosie-risk-modes/index.html');
  const text = norm(page('[data-blog-summary]').text() + ' ' + page('article').text());
  const meta = page('meta[name=description]').attr('content') || '';
  assert.match(text, new RegExp(levels.replace(/\$/g, '\\$')));
  assert.match(meta, new RegExp(levels.replace(/\$/g, '\\$')));
  assert.doesNotMatch(text + ' ' + meta, /cash only for stocks/i);
  const index = load('blog/index.html');
  const teaser = norm(index('[data-blog-entry="rosie-risk-modes"]').text());
  assert.match(teaser, new RegExp(levels.replace(/\$/g, '\\$')));
  assert.doesNotMatch(teaser, /cash only for stocks/i);
});
