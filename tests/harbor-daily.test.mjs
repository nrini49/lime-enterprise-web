/**
 * Harbor Now daily publisher (2026-11-25): fixed Rosie templates, Rosie's own
 * watchlists only, words-only by default, NYSE calendar,
 * and the GitHub Actions workflow's safety switches.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, cpSync, writeFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { compose, composeMidday, composeWrapup, middayEmailText, analyze, shareWord, moveWord, roughPct, rangeSeat, rangeShort, SCHEMA, MIDDAY_SCHEMA, WRAPUP_SCHEMA } from '../src/harbor-compose.mjs';
import { isTradingDay, prevTradingDay, expectedEditionDate, tradingDaysLate, addDays } from '../src/harbor-calendar.mjs';
import { publicEdition, publicMidday, publicWrapup, buildHarbor, checkKey, DROPPED_FIELDS, VOICE_DIR } from '../src/harbor.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(readFileSync(path.join(root, rel), 'utf8'));
const config = readJson('data/harbor-config.json');
const cal = readJson('data/market-calendar.json');
const sectors = readJson('data/sector-members.json');
const glossary = readJson('data/harbor-glossary.json');
const fixture = (lvl) => readJson(`tests/fixtures/harbor-daily-2026-11-24.${lvl}.json`);
const DATE = '2026-11-24';

/** Deterministic pseudo-random numbers so many different days are exercised. */
function rng(seed) {
  let x = seed >>> 0 || 1;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const DAYS = (() => {
  const out = [];
  let d = DATE;
  while (out.length < 130) {
    if (isTradingDay(d, cal)) out.unshift(d);
    d = new Date(Date.parse(`${d}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
  }
  return out;
})();
const allSymbols = () => [
  ...new Set([
    ...config.index_funds.map((f) => f.symbol), ...config.sector_funds, ...config.watchlist_i.symbols,
    ...config.watchlist_ii.symbols, ...Object.values(sectors.sectors).flatMap((x) => x.members), '^VIX', 'XRP',
  ]),
];
/** A random walk per symbol; `drift(sym)` (% per day) can force a direction. */
function syntheticSeries(seed, { vol = 1.5, drift = () => 0 } = {}) {
  const r = rng(seed);
  const series = {};
  for (const s of allSymbols()) {
    let c = 20 + r() * 400;
    const dr = drift(s) ?? (r() - 0.5) * 0.6;
    series[s] = DAYS.map((d) => {
      c *= 1 + (dr + (r() - 0.5) * 2 * vol) / 100;
      return { d, c };
    });
  }
  return series;
}
const make = (series, dataLevel = 'words') => compose({ date: DATE, series, config, sectors, glossary, dataLevel });
const editionText = (ed) =>
  [ed.title, ...(ed.lead || [ed.tag]), ...(ed.convergence ? [ed.convergence.summary, ...ed.convergence.items] : []),
    ...ed.rows.flatMap((r) => [r.read, r.change, r.price, r.high52]), ed.sentiment.label, ed.sentiment.qualifier,
    ed.volatility, ed.tone, ...ed.cluster].join(' \n ');

test('daily: every generated edition passes the Harbor voice gates with no voice file, in both data levels', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const series = syntheticSeries(seed, { vol: seed % 5 === 0 ? 0.2 : 1.8 });
    for (const dataLevel of ['words', 'pct']) {
      // publicEdition throws HarborVoiceError on any directive, advice or "we/our/us" wording.
      const ed = publicEdition(DATE, make(series, dataLevel));
      assert.equal(ed.schema, SCHEMA);
      assert.equal(ed.convergence.items.length, 3, `seed ${seed}: three legs`);
    }
  }
});

test('daily: the edition leads with whether the three lights line up, and the legs follow Rosie\'s rules', () => {
  // Everything climbing steadily: tide rising, hot sector rising, names rising -> all three.
  const up = make(syntheticSeries(11, { vol: 0.3, drift: (s) => (s === '^VIX' ? -0.5 : 0.4 + (s.length % 3) * 0.15) }));
  assert.equal(up.lead.length, 4, 'four opening bullets');
  assert.match(up.lead[0], /^Line-up: all three of the Keelwise Trading server\'s lights today \(lining up: the Keelwise Trading server\'s signals agree\)$/);
  assert.match(up.lead[1], /^Tide \(index trend\): rising, /);
  assert.match(up.lead[2], /^Hot sector \(strongest vs the broad market\): .+, rising with the tide$/);
  assert.match(up.lead[3], /^Top names inside: .+, rising and stronger than SPY$/);
  assert.match(up.title, /^All three line up: indexes rising, .+ leading, .+ strongest inside it$/);
  assert.equal(up._sources.legs.tide, 'yes');
  assert.match(up.convergence.items[0], /^Lined up: the tide\./);
  // Indexes falling, one sector fund rising hard: a crosscurrent, nothing lines up.
  const cross = make(syntheticSeries(12, { vol: 0.3, drift: (s) => (s === 'XLU' ? 0.8 : s === '^VIX' ? 0.5 : -0.5) }));
  assert.equal(cross._sources.hot_sector, 'XLU');
  assert.match(cross.title, /^No line-up: Utilities rising while the indexes are not$/);
  assert.match(cross.lead[2], /^Hot sector \(strongest vs the broad market\): Utilities, rising while the tide goes out, a crosscurrent \(a sector moving against the tide\)$/);
  assert.match(cross.lead[0], /^Line-up: none of the Keelwise Trading server's three lights today/);
  assert.match(cross.lead[1], /^Tide \(index trend\): going out, /);
});

test('daily: "rising" is Rosie\'s all-three-rising test on daily closes (above a rising trend average)', () => {
  const rows = (f) => DAYS.map((d, i) => ({ d, c: f(i) }));
  assert.equal(analyze(rows((i) => 100 + i), DATE).rising, true);
  assert.equal(analyze(rows((i) => 300 - i), DATE).rising, false);
  assert.equal(analyze(rows((i) => 100 + i), DATE).colour, 'green');
  assert.equal(analyze(rows((i) => 300 - i), DATE).colour, 'red');
  assert.equal(analyze(rows((i) => 100 + i).slice(0, -1), DATE), null, 'no close for the day itself: no read');
});

test('daily: every metaphor is defined in brackets the first time it appears, from the glossary, and only then', () => {
  for (let seed = 1; seed <= 120; seed++) {
    const ed = publicEdition(DATE, make(syntheticSeries(seed, { vol: seed % 3 ? 1.8 : 0.4 })));
    const text = editionText(ed);
    for (const e of glossary.entries) {
      const n = text.split(`(${e.inline})`).length - 1;
      assert.ok(n <= 1, `seed ${seed}: "${e.image}" defined ${n} times`);
    }
    for (const [id, word] of [['tide', 'tide'], ['weather', 'weather'], ['hot_sector', 'hot sector'], ['trend_line', 'trend line']]) {
      const e = glossary.entries.find((x) => x.id === id);
      const first = text.search(new RegExp(`\\b${word}`, 'i'));
      assert.ok(first >= 0, `seed ${seed}: ${id} used`);
      const def = text.indexOf(`(${e.inline})`);
      assert.ok(def > first && def - first < word.length + 8, `seed ${seed}: "${word}" first appears without its meaning`);
    }
  }
});

test('glossary: one image per trading term, each with an inline meaning, a full meaning and the technical term', () => {
  const images = glossary.entries.map((e) => e.image.toLowerCase());
  assert.equal(new Set(images).size, images.length);
  assert.equal(new Set(glossary.entries.map((e) => e.term)).size, glossary.entries.length);
  const byTerm = Object.fromEntries(glossary.entries.map((e) => [e.term, e.image]));
  assert.equal(byTerm['The swell (volatility)'], 'the weather');
  assert.equal(byTerm.Resistance, 'a headwind');
  assert.equal(byTerm.Support, 'an anchorage');
  assert.equal(byTerm['Market trend (broad indexes)'], 'the tide');
  assert.equal(byTerm.Momentum, 'the wind picking up');
  assert.equal(byTerm['Signal convergence'], 'the lights line up');
  assert.doesNotThrow(() => checkKey(glossary));
});

test('daily: words mode prints no market numbers at all; pct mode prints only rounded % and counts, never prices', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const series = syntheticSeries(seed);
    const words = editionText(publicEdition(DATE, make(series, 'words')));
    assert.doesNotMatch(words, /\d/, `seed ${seed}: words mode has a digit`);
    const pct = editionText(publicEdition(DATE, make(series, 'pct')));
    const stripped = pct.replace(/[+-]?\d+\.\d%/g, '').replace(/\(\d+ of \d+\)/g, '');
    assert.doesNotMatch(stripped, /\d/, `seed ${seed}: pct mode has a number other than a rounded % or a count`);
  }
  assert.equal(roughPct(0.04), '0.0%');
  assert.equal(roughPct(-1.26), '-1.3%');
  assert.equal(roughPct(2.04), '+2.0%');
});

test('daily: only Rosie\'s lists and sector funds; no news, no XRP; Watchlist II named only via Rosie\'s own sector ranking', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const raw = make(syntheticSeries(seed), 'pct');
    const text = JSON.stringify({ ...raw, _sources: undefined });
    assert.doesNotMatch(text, /\bXRP\b/);
    const hotMembers = new Set(sectors.sectors[raw._sources.hot_sector].members);
    const onlyII = config.watchlist_ii.symbols.filter((s) => !config.watchlist_i.symbols.includes(s) && !config.sector_funds.includes(s));
    for (const s of onlyII) {
      if (new RegExp(`\\b${s}\\b`).test(text)) assert.ok(hotMembers.has(s), `seed ${seed}: Watchlist II name ${s} published outside the hot-sector ranking`);
    }
    for (const line of raw.cluster) assert.match(line, /^(Coolest sector|Watchlist I|Watchlist II)\b/);
    assert.deepEqual(Object.keys(raw).sort(), ['_sources', 'cluster', 'convergence', 'data_level', 'lead', 'schema', 'tag', 'title', 'weather']);
    for (const f of ['account', 'checklist', 'body_muted']) assert.ok(!(f in raw) && f in DROPPED_FIELDS);
    assert.doesNotMatch(text, /earnings|catalyst|headline|news|report(s|ed)? (today|tomorrow)/i);
  }
  assert.ok(!config.watchlist_i.symbols.includes('XRP') && !config.watchlist_ii.symbols.includes('XRP'));
  assert.equal(config.watchlist_ii.name_symbols, false, 'Watchlist II stays unnamed as a list (no re-posting of picks)');
  assert.equal(config.data_level, 'words', 'words-only is the default until the lawyer clears percent changes');
});

test('daily: Rosie speaks in the first person, describes, and promises nothing', () => {
  const ed = publicEdition(DATE, fixture('words'));
  assert.match(ed.lead[0], /\bthe Keelwise Trading server's three lights\b/);
  const said = editionText(ed).replace('not a survey or a forecast', '');
  assert.doesNotMatch(said, /\b(will|guarantee|expect|forecast(s|ed)?|predict|profit|win(s|ning)?|benefit|promising)\b/i);
});

test('daily: the word scales read sensibly', () => {
  assert.equal(shareWord(0, 10), 'none');
  assert.equal(shareWord(10, 10), 'all');
  assert.equal(shareWord(8, 10), 'most');
  assert.equal(shareWord(5, 10), 'about half');
  assert.equal(shareWord(1, 10), 'only a few');
  assert.equal(moveWord(0.05), 'closed flat');
  assert.equal(moveWord(-0.6), 'slipped');
  assert.equal(moveWord(2.5), 'jumped');
});

test('daily: missing index-fund or VIX data fails loudly instead of publishing a guess', () => {
  const series = syntheticSeries(7);
  delete series.SPY;
  assert.throws(() => make(series), /SPY/);
  const s2 = syntheticSeries(7);
  delete s2['^VIX'];
  assert.throws(() => make(s2), /VIX/);
});

test('calendar: the copy matches Rosie\'s NYSE table, and holidays, weekends and early closes behave', () => {
  assert.deepEqual(cal.calendar_years, [2026, 2027]);
  assert.equal(Object.keys(cal.full_closures).length, 20);
  assert.equal(Object.keys(cal.early_closes).length, 3);
  assert.equal(isTradingDay('2026-11-26', cal), false, 'Thanksgiving');
  assert.equal(isTradingDay('2026-11-27', cal), true, 'early close is a trading day');
  assert.equal(isTradingDay('2026-11-28', cal), false, 'Saturday');
  assert.equal(isTradingDay('2026-07-03', cal), false, 'observed holiday');
  assert.equal(prevTradingDay('2026-11-27', cal), '2026-11-25');
  assert.equal(prevTradingDay('2026-11-30', cal), '2026-11-27');
});

test('freshness: expected edition date and trading days late follow the calendar', () => {
  assert.equal(expectedEditionDate('2026-11-25', 17 * 60, cal), '2026-11-24', 'before 6:30 PM: yesterday');
  assert.equal(expectedEditionDate('2026-11-25', 18 * 60 + 31, cal), '2026-11-25');
  assert.equal(expectedEditionDate('2026-11-26', 20 * 60, cal), '2026-11-25', 'Thanksgiving: Wednesday');
  assert.equal(expectedEditionDate('2026-11-29', 12 * 60, cal), '2026-11-27', 'Sunday: Friday');
  assert.equal(tradingDaysLate('2026-11-25', '2026-11-25', cal), 0);
  assert.equal(tradingDaysLate('2026-11-25', '2026-11-27', cal), 1, 'Thanksgiving does not count');
  assert.equal(tradingDaysLate('2026-11-24', '2026-11-30', cal), 3);
});

test('render: a words edition shows no price columns; a pct edition shows only the rounded change; heading is "The operator\'s watch lists"', async () => {
  const { canonical, pages } = readJson('data/homepage.json');
  for (const lvl of ['words', 'pct']) {
    const tmp = mkdtempSync(path.join(tmpdir(), 'harbor-daily-'));
    mkdirSync(path.join(tmp, 'data', 'harbor'), { recursive: true });
    cpSync(path.join(root, 'data', 'harbor'), path.join(tmp, 'data', 'harbor'), { recursive: true });
    cpSync(path.join(root, VOICE_DIR), path.join(tmp, VOICE_DIR), { recursive: true });
    writeFileSync(path.join(tmp, 'data', 'harbor', '2026-11-24.data.json'), JSON.stringify(fixture(lvl)));
    await buildHarbor(tmp, canonical, { pages });
    const $ = cheerio.load(readFileSync(path.join(tmp, 'harbor-now', '2026-11-24', 'index.html'), 'utf8'));
    const heads = $('[data-harbor-table] thead th').map((_, e) => $(e).text().trim()).get();
    assert.deepEqual(heads, lvl === 'words' ? ['Fund and how it closed'] : ['Fund', 'Change']);
    assert.equal($('[data-harbor-table] tbody tr').length, 4);
    assert.equal($('h2.hn-h').filter((_, e) => $(e).text() === "The operator's watch lists").length, 1);
    assert.equal($('[data-harbor-lead] li').length, 4, 'the opening is four bullets');
    assert.equal($('.hn-panel .hn-tag').length, 0, 'no run-on paragraph above the bullets');
    assert.equal($('[data-harbor-convergence] li').length, 3, 'the three lights');
    assert.ok($('[data-harbor-convergence]').index() < $('[data-harbor-table]').closest('.table-wrap').index(), 'the line-up comes before the table');
    assert.equal($('#how-to-read[data-harbor-key]').length, 1);
    assert.equal($('[data-harbor-glossary] dt').length, glossary.entries.length);
    for (const e of glossary.entries) assert.ok($('[data-harbor-glossary]').text().includes(e.meaning), `key shows ${e.id}`);
    const rules = $('[data-harbor-glossary] a[href="/how-keelwise-trading-works/#evidence"]');
    assert.equal(rules.length, 1);
    assert.equal(rules.text().replace(/\s+/g, ' ').trim(), 'Trading plan and risk rules');
    assert.equal(rules.attr('target'), undefined, 'a link to this site stays in the same window');
    if (lvl === 'words') assert.doesNotMatch($('.hn-panel').text() + $('[data-harbor-cluster]').text(), /\d{1,3}\.\d/);
    // The archive's own pages are unchanged in shape: still four columns.
    const old = cheerio.load(readFileSync(path.join(tmp, 'harbor-now', '2026-09-29', 'index.html'), 'utf8'));
    assert.equal(old('[data-harbor-table] thead th').length, 4);
  }
});

test('publisher: an existing edition stays put and is marked for a later upload', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'harbor-exists-'));
  const out = path.join(dir, 'github-output');
  const r = spawnSync(
    process.execPath,
    [path.join(root, 'scripts/harbor-daily.mjs'), '--date=2026-11-27', '--scheduled'],
    { encoding: 'utf8', env: { ...process.env, HARBOR_DRY_RUN: 'false', GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: '' } },
  );
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /edition exists/);
  assert.match(readFileSync(out, 'utf8'), /status=upload/);
  assert.doesNotMatch(r.stdout, /wrote /);
});

test('publisher: a scheduled close run that starts after midnight New York time describes the previous trading day', () => {
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'harbor-late-')), 'github-output');
  const r = spawnSync(process.execPath, [path.join(root, 'scripts/harbor-daily.mjs'), '--scheduled'], {
    encoding: 'utf8',
    env: { ...process.env, HARBOR_DRY_RUN: 'false', GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: '', HARBOR_NOW_TODAY: '2026-11-30', HARBOR_NOW_MINUTES: String(2 * 60) },
  });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /late scheduled run .* 2026-11-27/);
  assert.match(readFileSync(out, 'utf8'), /date=2026-11-27/);
});

test('publisher: a scheduled midday run that starts after 1:30 PM ET writes nothing and says it is too late for a 12:30 reading', () => {
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'harbor-midday-late-')), 'github-output');
  const r = spawnSync(process.execPath, [path.join(root, 'scripts/harbor-daily.mjs'), '--midday', '--scheduled'], {
    encoding: 'utf8',
    env: { ...process.env, HARBOR_DRY_RUN: 'false', GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: '', HARBOR_NOW_TODAY: '2030-01-02', HARBOR_NOW_MINUTES: String(21 * 60 + 51) },
  });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /skip: too late for a 12:30 reading/);
  assert.doesNotMatch(r.stdout, /wrote /);
  assert.match(readFileSync(out, 'utf8'), /status=skipped/);
});

test('publisher: --verify --midday fails a scheduled midday run whose midday is missing, and is quiet otherwise', () => {
  const run = (today, minutes, dry = 'false') =>
    spawnSync(process.execPath, [path.join(root, 'scripts/harbor-daily.mjs'), '--verify', '--midday'], {
      encoding: 'utf8',
      env: { ...process.env, HARBOR_DRY_RUN: dry, GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '', HARBOR_NOW_TODAY: today, HARBOR_NOW_MINUTES: String(minutes) },
    });
  // Tue Dec 8, 9:51 PM: due today, and the hand-posted Midday in the harbor exists.
  assert.equal(run('2026-12-08', 21 * 60 + 51).status, 0);
  // Wed Jan 2 2030, 9:51 PM: a midday is due and neither midday file exists, so the run goes red.
  const missing = run('2030-01-02', 21 * 60 + 51);
  assert.equal(missing.status, 1, missing.stdout + missing.stderr);
  assert.match(missing.stderr, /The 2030-01-02 midday was not posted/);
  // Early cron, weekend and dry run stay quiet.
  assert.equal(run('2030-01-02', 11 * 60 + 30).status, 0);
  assert.equal(run('2026-11-28', 21 * 60).status, 0);
  assert.equal(run('2030-01-02', 21 * 60, 'true').status, 0);
});

test('publisher: --verify fails a scheduled close run that should have left a close and did not, and is quiet otherwise', () => {
  const run = (today, minutes, dry = 'false') =>
    spawnSync(process.execPath, [path.join(root, 'scripts/harbor-daily.mjs'), '--verify'], {
      encoding: 'utf8',
      env: { ...process.env, HARBOR_DRY_RUN: dry, GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '', HARBOR_NOW_TODAY: today, HARBOR_NOW_MINUTES: String(minutes) },
    });
  // Mon Nov 30, 2 AM: the late run for Fri Nov 27, whose edition exists.
  assert.equal(run('2026-11-30', 120).status, 0);
  // Tue Dec 1, 6 PM: due today, and 2026-12-01 exists.
  assert.equal(run('2026-12-01', 18 * 60).status, 0);
  // Wed Jan 2 2030, 6 PM: a close is due and there is no 2030-01-02 file, so the run goes red.
  const missing = run('2030-01-02', 18 * 60);
  assert.equal(missing.status, 1, missing.stdout + missing.stderr);
  assert.match(missing.stderr, /The 2030-01-02 close was not posted/);
  // Early cron, weekend, holiday and dry run stay quiet.
  assert.equal(run('2030-01-02', 16 * 60 + 30).status, 0);
  assert.equal(run('2026-11-28', 18 * 60).status, 0);
  assert.equal(run('2026-11-26', 18 * 60).status, 0);
  assert.equal(run('2030-01-02', 18 * 60, 'true').status, 0);
});

test('publisher: skips weekends and NYSE holidays without touching the network', () => {
  for (const [date, why] of [['2026-11-26', 'Thanksgiving'], ['2026-11-28', 'weekend']]) {
    const r = spawnSync(process.execPath, [path.join(root, 'scripts', 'harbor-daily.mjs'), `--date=${date}`, '--dry-run'], { encoding: 'utf8', env: { ...process.env, GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '' } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, new RegExp(`skip: ${date} is not a trading day: .*${why}`));
  }
});

test('workflow: weekday 5:30 PM ET crons, manual trigger, dry run by default, FTP secrets optional, only harbor-now/ uploaded', () => {
  const wf = readFileSync(path.join(root, '.github', 'workflows', 'harbor-daily.yml'), 'utf8');
  assert.match(wf, /cron: '30 21 \* \* 1-5'/);
  assert.match(wf, /cron: '30 22 \* \* 1-5'/);
  assert.match(wf, /workflow_dispatch:/);
  assert.match(wf, /dry_run:[\s\S]*?default: true/);
  assert.match(wf, /vars\.HARBOR_DRY_RUN == 'false' && 'false' \|\| 'true'/, 'scheduled runs are dry unless the variable says "false"');
  assert.match(wf, /if: steps\.gen\.outputs\.status == 'written'[\s\S]*Commit the edition/);
  assert.match(wf, /actions\/checkout@v7/);
  assert.match(wf, /actions\/setup-node@v7/);
  assert.match(wf, /status == 'written' \|\| steps\.gen\.outputs\.status == 'upload'/);
  assert.match(wf, /Upload skipped/);
  for (const s of ['HARBOR_FTP_HOST', 'HARBOR_FTP_USER', 'HARBOR_FTP_PASSWORD', 'HARBOR_FTP_DIR']) assert.match(wf, new RegExp(`secrets\\.${s}\\b`));
  assert.match(wf, /mirror --reverse --ignore-time --verbose harbor-now /);
  assert.match(wf, /cron: '40 20 \* \* 1-5'/);
  assert.match(wf, /cron: '40 21 \* \* 1-5'/);
  assert.doesNotMatch(wf, /--delete/);
  assert.match(wf, /ftp:ssl-force true/);
  assert.match(wf, /--env-password/, 'the password goes by environment, never on the command line');
  assert.doesNotMatch(wf, /echo[^\n]*\$\{?\{?\s*(secrets\.|\w*PASSWORD)/, 'no step prints a secret');
  assert.match(wf, /node --test tests\/harbor-now\.test\.mjs tests\/harbor-daily\.test\.mjs/);
});

test('daily: the opening is four short bullets, each one idea, never a run-on', () => {
  for (let seed = 1; seed <= 150; seed++) {
    for (const dataLevel of ['words', 'pct']) {
      const ed = publicEdition(DATE, make(syntheticSeries(seed, { vol: seed % 4 ? 1.8 : 0.3 }), dataLevel));
      assert.equal(ed.lead.length, 4, `seed ${seed}: four bullets`);
      ['Line-up: ', 'Tide', 'Hot sector', 'Top names inside: '].forEach((p, i) => assert.ok(ed.lead[i].startsWith(p), `seed ${seed}: bullet ${i + 1} is "${p}"`));
      for (const b of ed.lead) {
        assert.ok(!/\. [A-Z]/.test(b), `seed ${seed}: one sentence per bullet: ${b}`);
        // 24: Dan's wording turns SPY into 'the broad market' (two extra words).
        assert.ok(b.split(/\s+/).length <= 24, `seed ${seed}: bullet too long: ${b}`);
      }
    }
  }
});

test('daily: the title, the verdict bullet and the three lights always agree', () => {
  const words = ['none', 'one', 'two', 'all three'];
  for (let seed = 1; seed <= 300; seed++) {
    const raw = make(syntheticSeries(seed, { vol: seed % 3 ? 1.8 : 0.4 }));
    const legs = Object.values(raw._sources.legs);
    const n = legs.filter((l) => l === 'yes').length;
    assert.ok(raw.lead[0].includes(`${words[n]} of the Keelwise Trading server's three lights`) || (n === 3 && raw.lead[0].includes("all three of the Keelwise Trading server's lights")), `seed ${seed}: verdict ${raw.lead[0]} vs ${legs}`);
    const lead = { 3: /^All three/, 2: /^Two of three/, 1: /^One of three/, 0: /^No line-up/ }[n];
    assert.match(raw.title, lead, `seed ${seed}: title "${raw.title}" vs legs ${legs}`);
    if (raw._sources.legs.names === 'yes') assert.doesNotMatch(raw.title, /no name in it/, `seed ${seed}`);
    const named = /^Top names inside: (?!none)/.test(raw.lead[3]);
    if (/no name in it/.test(raw.title)) assert.ok(!named, `seed ${seed}: title says no name but bullet names some`);
  }
});


/* ---------- midday update and 4:30 wrap-up ---------- */

/** Add open/high/low on the session day so range and weather can be read in words. */
function withSessionBars(series, date, { vixFromOpen = 0, seats = {} } = {}) {
  const out = {};
  for (const [s, rows] of Object.entries(series)) {
    out[s] = rows.map((r) => {
      if (r.d !== date) return { ...r };
      const c = r.c;
      const want = seats[s];
      let o = c, h = c * 1.012, l = c * 0.988;
      if (want === 'top') {
        l = c * 0.985;
        h = c * 1.002;
        o = l * 1.002;
      } else if (want === 'bottom') {
        h = c * 1.015;
        l = c * 0.998;
        o = h * 0.998;
      }
      if (s === '^VIX') o = vixFromOpen === 0 ? c : c / (1 + vixFromOpen / 100);
      return { ...r, o, h, l };
    });
  }
  return out;
}

const sessionSeats = { SPY: 'top', QQQ: 'bottom', IWM: 'mid' };
const makeMidday = (series, opts = {}) => {
  const dated = withSessionBars(series, DATE, { vixFromOpen: 2, seats: sessionSeats, ...opts });
  return { dated, raw: composeMidday({ date: DATE, series: dated, session: null, config, sectors, glossary, source: 'test' }) };
};
const middayText = (raw) => [raw.tide, raw.weather, raw.lights, raw.range].join('\n');
const wrapupText = (raw) => [raw.tide, raw.weather_lights, raw.range].join('\n');
const noPeriodsOrPrices = (s) => {
  assert.doesNotMatch(s, /\d/, `digits in words-only line: ${s}`);
  assert.doesNotMatch(s, /50-day|50-session|\b\d+-day\b|\b\d+-session\b|period/i, s);
};

test('midday: four short lines, words only, no watch-ahead line, and the voice gates pass', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const { raw } = makeMidday(syntheticSeries(seed, { vol: seed % 5 === 0 ? 0.2 : 1.8 }));
    assert.equal(raw.schema, MIDDAY_SCHEMA);
    assert.equal(raw.data_level, 'words');
    const lines = [raw.tide, raw.weather, raw.lights, raw.range];
    assert.equal(lines.length, 4);
    assert.ok(!('next' in raw) && !('spy_trend' in raw));
    const text = middayText(raw);
    noPeriodsOrPrices(text);
    assert.doesNotMatch(text, /\b(watch|waiting|should|must|you|your|profit|forecast|predict)\b/i);
    publicMidday(DATE, raw); // throws if advice or "we"
    assert.match(raw.tide, /^Tide \(index trend\): /);
    assert.match(raw.weather, /^The weather \(calm or stormy, per the swell\) /);
    assert.match(raw.lights, /^Line-up: .+, with /);
    assert.match(raw.range, /^Morning range: SPY .+, QQQ .+, IWM /);
    assert.match(raw.range, /near the top|mid-range|near the bottom/);
  }
});

test('midday: range seats and weather versus the open are described in words', () => {
  const series = syntheticSeries(11, { vol: 0.3, drift: (s) => (s === '^VIX' ? -0.5 : 0.4) });
  const { raw } = makeMidday(series, { vixFromOpen: 2, seats: sessionSeats });
  assert.match(raw.range, /SPY near the top/);
  assert.match(raw.range, /QQQ near the bottom/);
  assert.match(raw.range, /IWM mid-range/);
  assert.match(raw.weather, /turned choppy from the open/);
  const calm = makeMidday(series, { vixFromOpen: -2, seats: sessionSeats }).raw;
  assert.match(calm.weather, /turned calmer from the open/);
  assert.equal(rangeShort(rangeSeat(10, 10, 9)), 'near the top');
  assert.equal(rangeShort(rangeSeat(9, 10, 9)), 'near the bottom');
  assert.equal(rangeShort(rangeSeat(9.5, 10, 9)), 'mid-range');
});

test('midday: the operator email is the same four lines and is not a send step', () => {
  const { raw } = makeMidday(syntheticSeries(11, { vol: 0.3 }));
  const email = middayEmailText(raw);
  assert.match(email, /^Subject: Harbor Now, 12:30 update/m);
  assert.doesNotMatch(email, /From Rosie/);
  assert.match(email, /Update, 12:30 PM ET/);
  for (const line of [raw.tide, raw.weather, raw.lights, raw.range]) assert.ok(email.includes(line));
  assert.doesNotMatch(email, /\b(send|sent|mail to)\b/i);
  noPeriodsOrPrices([raw.tide, raw.weather, raw.lights, raw.range].join('\n'));
});

test('wrap-up: three lines, words only, compares with midday when present', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const series = withSessionBars(syntheticSeries(seed, { vol: seed % 4 ? 1.8 : 0.3 }), DATE, {
      vixFromOpen: seed % 2 ? 2 : -2,
      seats: sessionSeats,
    });
    const midday = composeMidday({ date: DATE, series, config, sectors, glossary, source: 'test' });
    const wrap = composeWrapup({ date: DATE, series, config, sectors, glossary, midday, source: 'test' });
    assert.equal(wrap.schema, WRAPUP_SCHEMA);
    const lines = [wrap.tide, wrap.weather_lights, wrap.range];
    assert.equal(lines.length, 3);
    const text = wrapupText(wrap);
    noPeriodsOrPrices(text);
    assert.doesNotMatch(text, /\b(watch|should|must|you|your|profit|forecast|predict)\b/i);
    publicWrapup(DATE, wrap);
    assert.match(wrap.tide, /at the close/);
    assert.match(wrap.weather_lights, /leading sector/);
    assert.match(wrap.range, /^Full-day range: SPY .+, QQQ .+, IWM /);
    assert.equal(wrap._sources.compared_to_midday, true);
  }
});

test('wrap-up: without a midday file the three lines still describe the close, and still pass the gates', () => {
  const series = withSessionBars(syntheticSeries(11, { vol: 0.3 }), DATE, { vixFromOpen: -1, seats: sessionSeats });
  const wrap = composeWrapup({ date: DATE, series, config, sectors, glossary, midday: null, source: 'test' });
  assert.equal([wrap.tide, wrap.weather_lights, wrap.range].length, 3);
  assert.doesNotMatch(wrapupText(wrap), /midday/);
  noPeriodsOrPrices(wrapupText(wrap));
  publicWrapup(DATE, wrap);
  assert.equal(wrap._sources.compared_to_midday, false);
});

test('render: the dated page and the index keep the 12:30 section and add the 4:30 wrap-up; no account P/L', async () => {
  const { canonical, pages } = readJson('data/homepage.json');
  const tmp = mkdtempSync(path.join(tmpdir(), 'harbor-midday-'));
  mkdirSync(path.join(tmp, 'data', 'harbor'), { recursive: true });
  cpSync(path.join(root, 'data', 'harbor'), path.join(tmp, 'data', 'harbor'), { recursive: true });
  cpSync(path.join(root, VOICE_DIR), path.join(tmp, VOICE_DIR), { recursive: true });
  const series = withSessionBars(syntheticSeries(11, { vol: 0.3 }), DATE, { vixFromOpen: 2, seats: sessionSeats });
  const mid = composeMidday({ date: DATE, series, config, sectors, glossary, source: 'test' });
  const wrap = composeWrapup({ date: DATE, series, config, sectors, glossary, midday: mid, source: 'test' });
  writeFileSync(path.join(tmp, 'data', 'harbor', `${DATE}.midday.json`), JSON.stringify(mid));
  writeFileSync(path.join(tmp, 'data', 'harbor', `${DATE}.wrapup.json`), JSON.stringify(wrap));
  await buildHarbor(tmp, canonical, { pages });
  for (const rel of [`harbor-now/${DATE}/index.html`]) {
    const $ = cheerio.load(readFileSync(path.join(tmp, rel), 'utf8'));
    const midEl = $('[data-harbor-midday]');
    const wrapEl = $('[data-harbor-wrapup]');
    assert.equal(midEl.length, 1, `${rel}: midday section`);
    assert.equal(wrapEl.length, 1, `${rel}: wrap-up section`);
    assert.equal(midEl.find('li').length, 4, `${rel}: four midday lines`);
    assert.equal(wrapEl.find('> .hover-panel__body > p').length, 3, `${rel}: three wrap-up lines`);
    assert.match(midEl.find('.label').text(), /Update, 12:30 PM ET/);
    assert.match(wrapEl.find('.label').text(), /Wrap-up, 4:30 PM ET/);
    const text = midEl.text() + wrapEl.text();
    assert.doesNotMatch(text, /\d{1,3}\.\d/);
    assert.doesNotMatch(text, /50-day|50-session|P\/L|profit|account/i);
    assert.ok(midEl.index() < wrapEl.index(), `${rel}: midday precedes wrap-up`);
  }
  const latestClose = readdirSync(path.join(tmp, 'data', 'harbor'))
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.data\.json$/.test(f))
    .map((f) => f.slice(0, 10))
    .sort()
    .at(-1);
  writeFileSync(path.join(tmp, 'data', 'harbor', `${latestClose}.midday.json`), JSON.stringify(mid));
  writeFileSync(path.join(tmp, 'data', 'harbor', `${latestClose}.wrapup.json`), JSON.stringify(wrap));
  await buildHarbor(tmp, canonical, { pages });
  const $i = cheerio.load(readFileSync(path.join(tmp, 'harbor-now', 'index.html'), 'utf8'));
  assert.equal($i('[data-harbor-midday]').length, 1, 'index shows the midday section on the latest close');
  assert.equal($i('[data-harbor-wrapup]').length, 1, 'index shows the wrap-up on the latest close');
});

test('render: a midday-only date gets its own page and appears on the index', async () => {
  const { canonical, pages } = readJson('data/homepage.json');
  const tmp = mkdtempSync(path.join(tmpdir(), 'harbor-midday-only-'));
  mkdirSync(path.join(tmp, 'data', 'harbor'), { recursive: true });
  cpSync(path.join(root, 'data', 'harbor'), path.join(tmp, 'data', 'harbor'), { recursive: true });
  cpSync(path.join(root, VOICE_DIR), path.join(tmp, VOICE_DIR), { recursive: true });
  const latestClose = readdirSync(path.join(tmp, 'data', 'harbor'))
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.data\.json$/.test(f))
    .map((f) => f.slice(0, 10))
    .sort()
    .at(-1);
  let next = addDays(latestClose, 1);
  while (!isTradingDay(next, cal)) next = addDays(next, 1);
  const series = withSessionBars(syntheticSeries(11, { vol: 0.3 }), DATE, { vixFromOpen: 1, seats: sessionSeats });
  // Re-stamp the last bar onto the next trading day for a later midday-only session.
  const shifted = {};
  for (const [s, rows] of Object.entries(series)) {
    shifted[s] = rows.map((r) => (r.d === DATE ? { ...r, d: next } : r));
  }
  const mid = composeMidday({ date: next, series: shifted, config, sectors, glossary, source: 'test' });
  writeFileSync(path.join(tmp, 'data', 'harbor', `${next}.midday.json`), JSON.stringify(mid));
  await buildHarbor(tmp, canonical, { pages });
  const page = path.join(tmp, 'harbor-now', next, 'index.html');
  assert.ok(existsSyncFile(page), 'midday-only dated page');
  const $p = cheerio.load(readFileSync(page, 'utf8'));
  assert.equal($p('[data-harbor-midday]').length, 1);
  assert.equal($p('[data-harbor-wrapup]').length, 0);
  assert.equal($p('[data-harbor-table]').length, 0, 'no close table before the close edition');
  assert.equal($p('[data-harbor-fresh]').length, 0, 'no freshness note on the midday page');
  const $i = cheerio.load(readFileSync(path.join(tmp, 'harbor-now', 'index.html'), 'utf8'));
  assert.ok($i('[data-harbor-midday]').text().includes('Tide') || $i('body').text().includes('12:30'));
  assert.equal($i('[data-harbor-fresh]').length, 0, 'no freshness note on the index');
});

test('publisher: --midday skips weekends and holidays, and skips scheduled runs before 12:15 PM ET', () => {
  for (const [date, why] of [['2026-11-26', 'Thanksgiving'], ['2026-11-28', 'weekend']]) {
    const r = spawnSync(process.execPath, [path.join(root, 'scripts', 'harbor-daily.mjs'), '--midday', `--date=${date}`, '--dry-run'], { encoding: 'utf8', env: { ...process.env, GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '' } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, new RegExp(`skip: ${date} is not a trading day: .*${why}`));
  }
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'harbor-midday-skip-')), 'github-output');
  const r = spawnSync(
    process.execPath,
    [path.join(root, 'scripts', 'harbor-daily.mjs'), '--midday', '--scheduled', '--date=2026-11-30', '--dry-run'],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_OUTPUT: out,
        GITHUB_STEP_SUMMARY: '',
        HARBOR_NOW_TODAY: '2026-11-30',
        HARBOR_NOW_MINUTES: String(12 * 60),
      },
    },
  );
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /skip: scheduled run before 12:15 PM ET/);
  assert.match(readFileSync(out, 'utf8'), /status=skipped/);
});

test('publisher: a midday dry run writes the json and the email file, never a close edition', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'harbor-midday-pub-'));
  const cache = path.join(dir, 'cache.json');
  const series = withSessionBars(syntheticSeries(11, { vol: 0.3 }), DATE, { vixFromOpen: 2, seats: sessionSeats });
  writeFileSync(cache, JSON.stringify({ source: 'test cache', series }));
  const out = path.join(dir, `${DATE}.midday.json`);
  const r = spawnSync(
    process.execPath,
    [path.join(root, 'scripts', 'harbor-daily.mjs'), '--midday', `--date=${DATE}`, '--dry-run', `--cache=${cache}`, `--out=${out}`],
    { encoding: 'utf8', env: { ...process.env, GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '' } },
  );
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /DRY RUN: wrote/);
  const mid = JSON.parse(readFileSync(out, 'utf8'));
  assert.equal(mid.schema, MIDDAY_SCHEMA);
  const email = readFileSync(path.join(dir, `${DATE}.midday-email.txt`), 'utf8');
  assert.match(email, /Subject: Harbor Now, 12:30 update/);
  assert.ok(email.includes(mid.tide));
  assert.equal(existsSyncFile(path.join(dir, `${DATE}.data.json`)), false);
});

function existsSyncFile(f) {
  try {
    readFileSync(f);
    return true;
  } catch {
    return false;
  }
}

test('workflow: weekday 12:30 PM ET crons, midday flag, dry run by default, no mail send, only harbor-now/ uploaded', () => {
  const wf = readFileSync(path.join(root, '.github', 'workflows', 'harbor-midday.yml'), 'utf8');
  assert.match(wf, /cron: '30 16 \* \* 1-5'/);
  assert.match(wf, /cron: '30 17 \* \* 1-5'/);
  assert.match(wf, /workflow_dispatch:/);
  assert.match(wf, /dry_run:[\s\S]*?default: true/);
  assert.match(wf, /vars\.HARBOR_DRY_RUN == 'false' && 'false' \|\| 'true'/);
  assert.match(wf, /--midday/);
  assert.doesNotMatch(wf, /sendmail|nodemailer|\bsmtp\b|mailgun|\bamazon ses\b/i);
  assert.match(wf, /mirror --reverse --ignore-time --verbose harbor-now /);
  assert.doesNotMatch(wf, /--delete/);
  assert.match(wf, /ftp:ssl-force true/);
  assert.match(wf, /--env-password/);
  assert.doesNotMatch(wf, /echo[^\n]*\$\{?\{?\s*(secrets\.|\w*PASSWORD)/);
  for (const s of ['HARBOR_FTP_HOST', 'HARBOR_FTP_USER', 'HARBOR_FTP_PASSWORD']) assert.match(wf, new RegExp(`secrets\\.${s}\\b`));
});

test('workflow: Harbor Now to www uploads harbor-now/ with --ignore-time and never deletes', () => {
  const wf = readFileSync(path.join(root, '.github', 'workflows', 'harbor-www.yml'), 'utf8');
  assert.match(wf, /mirror --reverse --ignore-time --verbose harbor-now /);
  assert.doesNotMatch(wf, /--delete/);
});
