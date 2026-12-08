/**
 * Public Rosie demo, Schwab (keelwise-trading-demo-schwab/, 2026-12-06): a static snapshot of the current
 * Rosie Schwab dashboard filled with SAMPLE data. The first customers are Schwab clients, so the
 * site's demo links open this page. Same rules as the earlier demo: static, inert, honest about
 * being a demo, and free of real account data.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const demoDir = path.join(root, 'keelwise-trading-demo-schwab');
const html = readFileSync(path.join(demoDir, 'index.html'), 'utf8');
const $ = cheerio.load(html);
const text = $('body').text().replace(/\s+/g, ' ');

test('schwab demo: sample-data banner is the first thing in the body', () => {
  const banner = $('#demo-banner');
  assert.equal(banner.length, 1);
  assert.ok(banner.text().includes('Demo with sample data. Buttons are display only; nothing connects to a broker.'));
  assert.doesNotMatch(banner.text(), /paper|not advice/i);
  assert.equal($('body').children().first().attr('id'), 'demo-banner');
});

test('schwab demo: stays out of search results', () => {
  assert.equal($('meta[name="robots"]').attr('content'), 'noindex');
});

test('schwab demo: no scripts, no forms, no inline handlers, no network references', () => {
  assert.equal($('script').length, 0, 'no <script>');
  assert.equal($('form').length, 0, 'no <form>');
  assert.ok(!/\son[a-z]+\s*=/i.test(html), 'no inline event handlers');
  assert.ok(!/https?:\/\//i.test(html), 'no absolute URLs of any kind');
  assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket|EventSource)\b/.test(html), 'no network APIs');
  assert.ok(!/\saction=/i.test(html), 'no form actions');
});

test('schwab demo: every control is inert', () => {
  $('button').each((_, b) => {
    assert.ok($(b).is('[disabled]'), `button "${$(b).text().trim()}" must be disabled`);
    assert.equal($(b).attr('type'), 'button');
  });
  $('input, select, textarea').each((_, el) => assert.ok($(el).is('[disabled]'), 'field disabled'));
  $('a').each((_, a) => assert.equal($(a).attr('href'), '/', 'only the site home link remains'));
});

test('schwab demo: it is the Schwab board, with sample data and no operator tools', () => {
  assert.ok(text.includes('SCHWAB · SAMPLE FEED'), 'the Schwab status chip says sample feed');
  assert.ok(!/SCHWAB CONNECTED|Schwab Live Feed/i.test(text), 'never claims a live Schwab connection');
  assert.ok(!/\bIBKR\b|Rosie IB|Interactive Brokers/.test(text), 'no IB wording on the Schwab demo');
  assert.ok($('.ov-value').toArray().some((el) => $(el).text().trim() === 'SAMPLE'), 'account is labelled sample');
  assert.doesNotMatch(text, /\bpaper\b/i);
  assert.ok(!/\d{8,}/.test(text), 'no account-number-like digit runs');
  assert.ok(!/log ?out|log ?in\b|sign in/i.test(text), 'no operator login controls');
  assert.ok(!/\.env\b|token|secret|127\.0\.0\.1|localhost|github|Rechtman/i.test(html), 'no internals');
  for (const id of ['panel-operator', 'panel-administrator', 'panel-diagnostics']) {
    assert.equal($(`[data-state-id="${id}"]`).length, 0, `${id} is not in the public demo`);
  }
  // Operator's Note is part of today's dashboard (operator messages live here).
  // Its state id is still panel-notes-to-operators. The body is sample-only.
  const note = $('[data-state-id="panel-notes-to-operators"]');
  assert.equal(note.length, 1, "Operator's Note is on the demo");
  assert.match(note.find('h2').text(), /Operator'?s Note/);
  assert.match(note.text(), /sample data/i);
  assert.ok(!note.attr('open') && !note.is('[open]'), "Operator's Note starts collapsed");
});

test('schwab demo: no IB or Vercel names, practice account wording, panels start closed with no carets', () => {
  assert.ok(!/Vercel/i.test(html), 'no Vercel name');
  assert.ok(!/\bIBKR\b|Rosie IB|Interactive Brokers/i.test(html), 'no IB wording');
  assert.doesNotMatch(text, /\bpaper\b/i);
  assert.equal($('details[open], details[open=""], details[open="open"]').length, 0, 'every panel starts collapsed');
  assert.equal($('svg.chev, .chev').length, 0, 'no caret icons');
});

test('schwab demo: every position has one broker-held protective stop, never trailing', () => {
  assert.ok(!/trail/i.test(text), 'no trailing stops in the visible text');
  const rows = $('details[data-state-id="panel-stops"] table').first().find('tr').slice(1);
  assert.equal(rows.length, 5, 'one row per sample position');
  rows.each((_, r) => assert.match($(r).text().replace(/\s+/g, ' '), /PROTECTED\s*STOP [\d.]+ \(WORKING\)/));
});

test('schwab demo: every local asset it references exists', () => {
  const refs = [...html.matchAll(/\s(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => u !== '/');
  for (const r of refs) {
    const file = r.split('#')[0].split('?')[0];
    assert.ok(existsSync(path.join(demoDir, file)), `missing asset ${r}`);
  }
});

// 2026-11-23 (owner t2029u, reviewer feedback: "the trade ticket menu does not work"). The demo is
// static and inert by design, so the Trade Ticket says so where people try it, and the notes no
// longer promise row clicks or sorting on this page.
test('schwab demo: the Trade Ticket says it is a demo picture, and no note promises clicks that do nothing', () => {
  const note = $('details[data-state-id="panel-trade-ticket"] [data-demo-ticket-note]');
  assert.equal(note.length, 1, 'one demo note inside the Trade Ticket');
  assert.match(note.text(), /Demo only/);
  assert.match(note.text(), /Nothing on this page can place an order/);
  assert.ok(!/(^|\. )Click a (row|column)/.test(text), 'no note tells the visitor to click a row or column here');
});

test('schwab demo: the sample figures agree with each other and the sample account is selected', () => {
  const money = (label) => {
    const el = $(`.ov-label, .stat-label, .aa-k`).filter((_, n) => $(n).text().trim() === label).first();
    assert.ok(el.length, `${label} is present`);
    return el.next().text().trim();
  };
  assert.equal(money('Total Account Value'), '$24,000.00');
  assert.equal(money('Net Liquidation'), '$24,000.00');
  assert.match($('.stat, [data-field="net_liquidation"], .acct-sum-grid').text() + $('details[data-state-id="panel-account-summary"]').text(), /\$24,000\.00/);
  assert.equal($('details[data-state-id="panel-account-summary"] .panel-head .meta, details[data-state-id="panel-account-summary"]').text().includes('Value: $24,000.00') || /Value:\s*\$24,000\.00/.test($('details[data-state-id="panel-account-summary"]').text()), true);
  const cash = money('Cash Available');
  const owned = money('Value of What You Own');
  const gross = $('details[data-state-id="panel-account-summary"]').text();
  assert.match(gross, new RegExp(owned.replace(/[$.]/g, '\\$&')));
  const toNum = (s) => Number(s.replace(/[$,]/g, ''));
  assert.equal(toNum(cash) + toNum(owned), 24000);
  assert.equal(money("Today's Gain or Loss"), '$103.70');
  assert.match($('details[data-state-id="panel-account-summary"]').text(), /Daily P&L\s*\$103\.70/);
  assert.match($('details[data-state-id="panel-account-summary"]').text(), /Unrealized P&L\s*\$103\.70/);

  const all = $('details[data-state-id="panel-all-accounts"]');
  assert.equal(all.length, 1);
  assert.doesNotMatch(all.text(), /No linked accounts loaded yet/i);
  assert.match(all.text(), /ACCT SAMPLE|SAMPLE/);
  assert.match(all.text(), /\$24,000\.00/);

  const be = $('#break-even-exit');
  assert.equal(be.length, 1);
  assert.doesNotMatch(be.text(), /no account selected/i);
  assert.match(be.text(), /ACCT SAMPLE|SAMPLE/);
  assert.doesNotMatch(html, /8713|1590/);

  const wl2 = $('details[data-state-id="panel-watchlist-ii"], details#panel-watchlist-ii, details:has(> summary h2)').filter((_, d) => $(d).find('h2').first().text().trim() === 'Watchlist II');
  assert.ok(wl2.length, 'Watchlist II is present');
  assert.equal(wl2.find('tbody tr').length, 5, 'Watchlist II has the same five sample names');
  assert.ok(!/\bETH\b|\bBTC\b|\bMSTR\b|\bXRP\b|\bMPJPY\b/.test(html), 'no live-holding tickers');
});
