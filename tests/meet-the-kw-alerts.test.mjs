/**
 * Public "Meet the KW alerts" page at /meet-the-kw-alerts/.
 * Self-hosted video, approved page-copy.md wording, a short link from
 * /indicators/, and no forbidden public terms.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';
import {
  PAGE_FILE,
  PAGE_PATH,
  PAGE_H1,
  PAGE_DESCRIPTION,
  VIDEO_SRC,
  VIDEO_POSTER,
  HARBOR_CREW_EMAIL,
} from '../src/meet-the-kw-alerts.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const menuLabels = JSON.parse(readFileSync(path.join(root, 'data/homepage.json'), 'utf8')).pages.map((p) => p.nav);
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const load = (file) => cheerio.load(readFileSync(path.join(root, file), 'utf8'));
const visible = (file) => {
  const html = readFileSync(path.join(root, file), 'utf8');
  const clone = cheerio.load(html);
  clone('script, style, .sr-only').remove();
  return norm(clone('body').text());
};

test('meet-the-kw-alerts: page is built, indexable, and not in the main menu', () => {
  assert.ok(existsSync(path.join(root, PAGE_FILE)), `${PAGE_FILE} exists`);
  const $ = load(PAGE_FILE);
  assert.equal($('[data-meet-the-kw-alerts]').length, 1);
  assert.equal($('meta[name="robots"]').attr('content'), 'index, follow');
  assert.equal($('link[rel="canonical"]').attr('href'), `https://www.limesignalworks.com${PAGE_PATH}`);
  assert.equal($('h1').length, 1);
  assert.equal(norm($('h1').text()), PAGE_H1);
  const labels = $('.masthead__nav a')
    .map((_, el) => norm($(el).text()))
    .get();
  assert.deepEqual(labels, menuLabels);
  assert.equal($('.masthead__nav a[aria-current]').length, 0);
  assert.equal($('.masthead__nav a[href*="meet-the-kw-alerts"]').length, 0);
  assert.equal($('form, input, textarea, select').filter((_, el) => $(el).closest('[data-contact]').length === 0).length, 0);
  assert.equal($('[data-contact-form]').length, 1);
});

test('meet-the-kw-alerts: self-hosted video has a poster, controls, and no autoplay', () => {
  const $ = load(PAGE_FILE);
  const video = $('[data-meet-the-kw-alerts] video');
  assert.equal(video.length, 1);
  assert.equal(video.attr('src'), VIDEO_SRC);
  assert.equal(video.attr('poster'), VIDEO_POSTER);
  assert.ok(video.attr('controls') !== undefined, 'player has controls');
  assert.equal(video.attr('autoplay'), undefined);
  assert.equal(video.attr('muted'), undefined);
  assert.equal(video.attr('loop'), undefined);
  const videoFile = path.join(root, VIDEO_SRC);
  const posterFile = path.join(root, VIDEO_POSTER);
  assert.ok(existsSync(videoFile) && statSync(videoFile).isFile(), `${VIDEO_SRC} exists`);
  assert.ok(existsSync(posterFile) && statSync(posterFile).isFile(), `${VIDEO_POSTER} exists`);
  assert.ok(statSync(videoFile).size > 1000, 'video file is not empty');
  const html = readFileSync(path.join(root, PAGE_FILE), 'utf8');
  assert.doesNotMatch(html, /<track\b/i, 'no captions track; other site videos do not have them');
  const ld = JSON.parse($('script[type="application/ld+json"]').text());
  const obj = (ld['@graph'] || []).find((n) => n['@type'] === 'VideoObject');
  assert.ok(obj, 'JSON-LD includes a VideoObject');
  assert.equal(obj.name, PAGE_H1);
  assert.equal(obj.description, PAGE_DESCRIPTION);
  assert.equal(obj.contentUrl, `https://www.limesignalworks.com${VIDEO_SRC}`);
  assert.equal(obj.thumbnailUrl, `https://www.limesignalworks.com${VIDEO_POSTER}`);
  assert.equal(obj.duration, 'PT1M32S');
  assert.equal($('meta[property="og:image"]').attr('content'), `https://www.limesignalworks.com${VIDEO_POSTER}`);
});

test('meet-the-kw-alerts: approved copy, six scripts, and no forbidden public terms', () => {
  const $ = load(PAGE_FILE);
  const tools = $('[data-meet-the-kw-alerts] #the-tools h3')
    .toArray()
    .map((el) => norm($(el).text()));
  assert.deepEqual(tools, [
    'KW Exhaustion™ + KW Rubber Band™',
    'KW Color Weather™',
    'KW Sniper™',
    'KW Notify™',
    'KW ScalpAlert+™',
    'KW Swing+™',
  ]);
  const text = visible(PAGE_FILE);
  assert.match(text, /The charts are always fresh and alive\. These invite-only TradingView tools mark conditions on your chart, so you can see the water clearly\./);
  assert.match(text, /LIME Harbor Master \(six scripts\) is all six scripts/);
  assert.match(text, /See the Keelwise Trading server, which follows written rules while you stay at the helm\./);
  assert.match(text, /You.re in the right place\. keelwisetrading\.com and limesignalworks\.com carry the same pages/);
  assert.equal(norm($('[data-risk-note]').text()), 'Trading has risk. This is for learning and education.');
  assert.equal($('[data-meet-the-kw-alerts] a[href^="mailto:"]').length, 0, 'no mailto until the mailbox is confirmed');
  assert.match(text, /harbor@keelwisetrading\.com/);
  const write = $('[data-meet-the-kw-alerts] a[href="#contact"]');
  assert.equal(write.length, 1);
  assert.equal(norm(write.text()), 'Write to us');
  assert.equal($('[data-meet-the-kw-alerts] a[href="/indicators/"]').length, 1);
  const rosie = $('[data-meet-the-kw-alerts] a[href="/try-keelwise-trading/"]');
  assert.equal(rosie.length, 1);
  assert.equal(norm(rosie.text()), 'See the Keelwise Trading server');
  assert.equal(rosie.attr('target') || null, null);
  assert.doesNotMatch(text, /KW Stretch™|KW Trend Tracking™/);
  assert.doesNotMatch(text, /\bpaper\b|\bbeta\b|free trial|win rate|Chrome Remote Desktop|\bIBKR\b|\bIB\b|Interactive Brokers|Vercel|Redis|Upstash/i);
  assert.doesNotMatch(text, /Rosie trades on|trades on (these|our|the) alerts/i);
  assert.doesNotMatch(text, /\$\d|Tastytrade|TastyTrade|TASTYTRADE/);
  // Every public KW name in the tools list carries a ™.
  for (const name of tools) {
    assert.match(name, /™/);
    assert.doesNotMatch(name, /®/);
  }
});

test('meet-the-kw-alerts: the indicators page links to it in the same window', () => {
  const $ = load('indicators/index.html');
  const link = $('a[href="/meet-the-kw-alerts/"]');
  assert.ok(link.length >= 1, 'indicators links to /meet-the-kw-alerts/');
  assert.equal(norm(link.first().text()), PAGE_H1);
  assert.equal(link.first().attr('target') || null, null);
});
