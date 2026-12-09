#!/usr/bin/env node
/**
 * Harbor Now daily publisher: the after-close edition, plus a 12:30 midday update.
 *
 *   node scripts/harbor-daily.mjs [--date=YYYY-MM-DD] [--dry-run] [--scheduled]
 *                                 [--data-level=words|pct] [--force] [--out=FILE]
 *                                 [--midday] [--verify]
 *
 *   --date        the session to describe (default: today in New York)
 *   --midday      write the 12:30 update (YYYY-MM-DD.midday.json and the operator
 *                 email text file). Without this flag, write the after-close edition
 *                 and, when a midday file is present, the 4:30 wrap-up.
 *   --dry-run     write to dist/harbor-dry-run/ (or --out), never to data/harbor/.
 *                 Also on when HARBOR_DRY_RUN is not "false".
 *   --scheduled   a cron run: skip quietly before 12:15 PM ET on --midday runs, or
 *                 before 5:15 PM ET on close runs (each workflow has one cron for
 *                 EST and one for EDT). When the close edition already exists, leave
 *                 the commentary and report status "upload" so the later cron can
 *                 still send newer files.
 *   --verify      guard for a scheduled close run (run after the edition steps): exit 1
 *                 when this is a run that should have written a close edition (after
 *                 5:15 PM ET, or before the 9:30 AM ET open for the previous close) and
 *                 data/harbor/<date>.data.json is missing. Quiet on weekends, holidays,
 *                 the early cron and dry runs.
 *   --data-level  override data/harbor-config.json for this run (close edition only;
 *                 midday and wrap-up stay words-only).
 *
 * It skips (exit 0) on weekends and NYSE holidays (data/market-calendar.json),
 * fails (exit 1) when data is missing, and always runs the Harbor voice gates
 * on what it wrote. A plain-text preview goes to stdout and, in GitHub Actions,
 * to the job summary. Nothing is uploaded or emailed here.
 */
import { readFile, writeFile, mkdir, appendFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  compose,
  composeMidday,
  composeWrapup,
  middayEmailText,
  rankSectors,
  sectorCandidates,
  sessionFromSeries,
} from '../src/harbor-compose.mjs';
import { isTradingDay, nyClock, calendarWarning, prevTradingDay } from '../src/harbor-calendar.mjs';
import { publicEdition, publicMidday, publicWrapup, longDate, HARBOR_NOTICE } from '../src/harbor.mjs';
import { fetchSeries, chooseProvider } from './harbor-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);

async function output(pairs) {
  if (!process.env.GITHUB_OUTPUT) return;
  await appendFile(process.env.GITHUB_OUTPUT, Object.entries(pairs).map(([k, v]) => `${k}=${v}\n`).join(''));
}
async function summary(text) {
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, text + '\n');
}
const exists = (p) => access(p).then(() => true, () => false);

/** New York clock, overridable in the test suite via HARBOR_NOW_TODAY and HARBOR_NOW_MINUTES. */
export function publisherClock() {
  if (process.env.HARBOR_NOW_TODAY && process.env.HARBOR_NOW_MINUTES != null && process.env.HARBOR_NOW_MINUTES !== '') {
    return { iso: process.env.HARBOR_NOW_TODAY, minutes: Number(process.env.HARBOR_NOW_MINUTES) };
  }
  return nyClock(new Date());
}

function dryDir(date) {
  const custom = typeof args.out === 'string' ? path.resolve(args.out) : null;
  if (custom) return path.dirname(custom);
  return path.join(root, 'dist', 'harbor-dry-run');
}

/** Plain-text preview of what the page will show (after the voice gates). */
export function previewText(date, raw) {
  const ed = publicEdition(date, raw);
  const lines = [
    `Harbor Now · Close of ${longDate(date)}`,
    `(${HARBOR_NOTICE})`,
    '',
    ed.title,
    ...(ed.lead ? ed.lead.map((l) => `- ${l}`) : [ed.tag]),
    '',
    ...(ed.convergence ? ["Where the Keelwise Trading server's signals line up", ed.convergence.summary, ...ed.convergence.items.map((i) => `- ${i}`), ''] : []),
    ...ed.rows.map((r) => `${r.symbol} (${r.name})${r.change ? ` ${r.change}` : ''}: ${r.read}`),
    '',
    `Sentiment: ${ed.sentiment.label} — ${ed.sentiment.qualifier}`,
    `Volatility (VIX): ${ed.volatility}`,
    `Tone: ${ed.tone}`,
    '',
    "The operator's watch lists",
    ...ed.cluster.map((c) => `- ${c}`),
  ];
  return lines.join('\n');
}

export function previewMidday(raw) {
  const ed = publicMidday('preview', raw);
  return [raw.heading || 'Update, 12:30 PM ET', ed.tide, ed.weather, ed.lights, ed.range].join('\n');
}

export function previewWrapup(raw) {
  const ed = publicWrapup('preview', raw);
  return [raw.heading || 'Wrap-up, 4:30 PM ET', ed.tide, ed.weather_lights, ed.range].join('\n');
}

async function loadJson(rel) {
  return JSON.parse(await readFile(path.join(root, rel), 'utf8'));
}

async function writeJson(file, obj) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

/** Close date a scheduled close run is expected to leave, or null while none is due yet. */
export function expectedClose(now, cal, early = 17 * 60 + 15) {
  if (now.minutes < 9 * 60 + 30) return prevTradingDay(now.iso, cal);
  if (isTradingDay(now.iso, cal) && now.minutes >= early) return now.iso;
  return null;
}

/**
 * Midday date a scheduled midday run is expected to leave. From 12:30 PM ET on a trading day it is
 * today; before the 9:30 AM ET open it is the previous trading day (a run GitHub started after
 * midnight). Otherwise null.
 */
export function expectedMidday(now, cal) {
  if (now.minutes < 9 * 60 + 30) return prevTradingDay(now.iso, cal);
  if (isTradingDay(now.iso, cal) && now.minutes >= 12 * 60 + 30) return now.iso;
  return null;
}

async function verifyMidday() {
  const now = publisherClock();
  const cal = await loadJson('data/market-calendar.json');
  if ((process.env.HARBOR_DRY_RUN ?? 'true') !== 'false') {
    console.log('verify: dry run, nothing is expected to be committed');
    return;
  }
  const date = expectedMidday(now, cal);
  if (!date) {
    console.log('verify: no midday is due yet on this run (early cron, weekend or holiday)');
    return;
  }
  // The midday reading is posted either by the midday workflow (data/harbor/<date>.midday.json) or
  // by hand as "Midday in the harbor" (data/today-in-the-harbor/<date>-midday.md).
  const auto = path.join(root, 'data', 'harbor', `${date}.midday.json`);
  const hand = path.join(root, 'data', 'today-in-the-harbor', `${date}-midday.md`);
  if (!(await exists(auto)) && !(await exists(hand))) {
    const msg = `The ${date} midday was not posted: neither data/harbor/${date}.midday.json nor data/today-in-the-harbor/${date}-midday.md exists after a scheduled midday run.`;
    console.error(`::error::${msg}`);
    await summary(`### Harbor Now midday not posted\n\n${msg}`);
    process.exit(1);
  }
  console.log(`verify: the ${date} midday is in place`);
}

async function verify() {
  const now = publisherClock();
  const cal = await loadJson('data/market-calendar.json');
  if ((process.env.HARBOR_DRY_RUN ?? 'true') !== 'false') {
    console.log('verify: dry run, nothing is expected to be committed');
    return;
  }
  const date = expectedClose(now, cal);
  if (!date) {
    console.log('verify: no close is due yet on this run (early cron, weekend or holiday)');
    return;
  }
  if (!(await exists(path.join(root, 'data', 'harbor', `${date}.data.json`)))) {
    const msg = `The ${date} close was not posted: data/harbor/${date}.data.json is missing after a scheduled close run.`;
    console.error(`::error::${msg}`);
    await summary(`### Harbor Now close not posted\n\n${msg}`);
    process.exit(1);
  }
  console.log(`verify: data/harbor/${date}.data.json is in place`);
}

async function main() {
  if (args.verify) return args.midday ? verifyMidday() : verify();
  const now = publisherClock();
  let date = typeof args.date === 'string' ? args.date : now.iso;
  const dry = Boolean(args['dry-run']) || (process.env.HARBOR_DRY_RUN ?? 'true') !== 'false';
  const midday = Boolean(args.midday);
  const cal = await loadJson('data/market-calendar.json');
  const config = await loadJson('data/harbor-config.json');
  // GitHub often starts scheduled runs hours late. A close run that lands after midnight New York
  // time, before the market opens, is the late run for the previous trading day, not an early run.
  if (!midday && args.scheduled && typeof args.date !== 'string' && now.minutes < 9 * 60 + 30) {
    date = prevTradingDay(now.iso, cal);
    console.log(`late scheduled run (before the open): describing the previous close, ${date}`);
  }
  const dataLevel = typeof args['data-level'] === 'string' ? args['data-level'] : process.env.HARBOR_DATA_LEVEL || config.data_level;
  const closeTarget = path.join(root, 'data', 'harbor', `${date}.data.json`);
  const middayTarget = path.join(root, 'data', 'harbor', `${date}.midday.json`);
  const wrapupTarget = path.join(root, 'data', 'harbor', `${date}.wrapup.json`);
  const emailTarget = path.join(root, 'data', 'harbor', `${date}.midday-email.txt`);

  const warn = calendarWarning(date, cal);
  if (warn) console.warn(`warning: ${warn}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`bad --date "${date}"`);
  if (!isTradingDay(date, cal)) {
    const why = cal.full_closures[date] ? `NYSE holiday (${cal.full_closures[date]})` : 'weekend';
    console.log(`skip: ${date} is not a trading day: ${why}`);
    await output({ status: 'skipped', date, reason: why });
    return;
  }
  // A scheduled midday run that starts after 1:30 PM ET can no longer describe 12:30 PM, so it
  // writes nothing. The guard at the end of the workflow turns a missed midday red.
  if (midday && args.scheduled && date === now.iso && now.minutes >= 13 * 60 + 30) {
    console.log('skip: too late for a 12:30 reading (scheduled midday run started after 1:30 PM ET)');
    await output({ status: 'skipped', date, reason: 'too late for a 12:30 reading' });
    return;
  }
  const early = midday ? 12 * 60 + 15 : 17 * 60 + 15;
  const earlyLabel = midday ? 'before 12:15 PM ET' : 'before 5:15 PM ET';
  if (args.scheduled && date === now.iso && now.minutes < early) {
    console.log(`skip: scheduled run ${earlyLabel} (the other cron covers today)`);
    await output({ status: 'skipped', date, reason: earlyLabel });
    return;
  }
  if (!midday && !dry && !args.force && (await exists(closeTarget))) {
    console.log(`edition exists: data/harbor/${date}.data.json — commentary stays; newer Harbor files can still upload`);
    await output({ status: 'upload', date, reason: 'edition exists' });
    return;
  }
  if (midday && !dry && !args.force && (await exists(middayTarget))) {
    console.log(`midday edition exists: data/harbor/${date}.midday.json — commentary stays; newer Harbor files can still upload`);
    await output({ status: 'upload', date, reason: 'midday edition exists' });
    return;
  }

  const never = new Set(config.never_publish || []);
  const sectors = JSON.parse(await readFile(path.join(root, 'data', 'sector-members.json'), 'utf8'));
  const symbols = [
    ...new Set([
      ...config.index_funds.map((f) => f.symbol),
      ...config.sector_funds,
      ...config.watchlist_i.symbols,
      ...config.watchlist_ii.symbols,
    ]),
  ].filter((s) => !never.has(s));
  // Midday needs today's in-session bar (open, high, low, last). Tiingo end-of-day
  // often does not have that bar yet, so midday always reads Yahoo.
  const provider = midday ? 'yahoo' : chooseProvider(config.provider);
  // --cache=FILE (local testing only): reuse fetched closes instead of asking the provider again.
  const cacheFile = typeof args.cache === 'string' ? path.resolve(args.cache) : null;
  const cached = cacheFile && (await exists(cacheFile)) ? JSON.parse(await readFile(cacheFile, 'utf8')) : null;
  const first = cached ? { series: cached.series, missing: [], source: cached.source } : await fetchSeries(symbols, date, { provider });
  const vixRes = cached ? { series: {} } : await fetchSeries(['^VIX'], date, { provider: 'yahoo' });
  const series = { ...first.series, ...vixRes.series };
  const missing = [...first.missing];

  const funds = config.index_funds.map((f) => f.symbol);
  const lostFunds = funds.filter((s) => !series[s]);
  if (lostFunds.length) throw new Error(`no ${date} closes for index funds ${lostFunds.join(', ')} (${first.source})`);
  if (!series['^VIX']) throw new Error(`no ${date} close for VIX`);
  for (const [name, list] of [['Watchlist I', config.watchlist_i.symbols], ['Watchlist II', config.watchlist_ii.symbols], ['sector funds', config.sector_funds]]) {
    const l = list.filter((s) => !never.has(s));
    const have = l.filter((s) => series[s]).length;
    if (have / l.length < (config.min_coverage ?? 0.8)) {
      throw new Error(`${name}: closes for only ${have} of ${l.length} symbols (missing ${l.filter((s) => !series[s]).join(', ')})`);
    }
  }
  // Second pass: the hot sector's member list (Rosie's own), for the strongest-names leg.
  const hot = rankSectors(series, date, config)[0];
  const extra = sectorCandidates(hot.etf, sectors, config).filter((s) => !series[s] && !missing.includes(s));
  if (extra.length) {
    const more = await fetchSeries(extra, date, { provider });
    Object.assign(series, more.series);
    missing.push(...more.missing);
  }
  if (missing.length) console.warn(`note: no closes for ${missing.join(', ')}; left out of today's reads`);
  if (cacheFile && !cached) await writeFile(cacheFile, JSON.stringify({ source: first.source, series }), 'utf8');

  const glossary = await loadJson('data/harbor-glossary.json');
  const neededSession = [...config.index_funds.map((f) => f.symbol), '^VIX'];
  const fromSeries = sessionFromSeries(series, date, neededSession);

  if (midday) {
    if (fromSeries.missing.length) {
      throw new Error(`no ${date} open/high/low/last for ${fromSeries.missing.join(', ')} (needed for the midday range and weather)`);
    }
    const raw = composeMidday({ date, series, session: fromSeries.session, config, sectors, glossary, source: first.source });
    const text = previewMidday(raw);
    const email = middayEmailText(raw);
    const outDir = dry ? dryDir(date) : path.join(root, 'data', 'harbor');
    const out = dry && typeof args.out === 'string' ? path.resolve(args.out) : path.join(outDir, `${date}.midday.json`);
    const emailOut = path.join(path.dirname(out), `${date}.midday-email.txt`);
    await writeJson(out, raw);
    await writeFile(emailOut, email.endsWith('\n') ? email : email + '\n', 'utf8');
    console.log(`${dry ? 'DRY RUN: wrote' : 'wrote'} ${path.relative(root, out)} and ${path.relative(root, emailOut)} (${first.source})\n`);
    console.log(text);
    await summary(`### Harbor Now midday ${date}${dry ? ' (dry run, not published)' : ''}\n\n\`\`\`\n${text}\n\`\`\``);
    await output({ status: dry ? 'dry-run' : 'written', date, file: path.relative(root, out) });
    return;
  }

  const raw = compose({ date, series, config, sectors, glossary, dataLevel, source: first.source });
  const text = previewText(date, raw); // throws HarborVoiceError if any line reads as advice
  const out = dry
    ? path.resolve(typeof args.out === 'string' ? args.out : path.join(root, 'dist', 'harbor-dry-run', `${date}.data.json`))
    : closeTarget;
  await writeJson(out, raw);

  const middayFile = dry ? path.join(path.dirname(out), `${date}.midday.json`) : middayTarget;
  const middayRaw = (await exists(middayFile)) ? JSON.parse(await readFile(middayFile, 'utf8')) : null;
  let wrapNote = '';
  if (fromSeries.missing.length && middayRaw) {
    console.warn(`note: no full-day range for ${fromSeries.missing.join(', ')}; wrap-up skipped`);
  } else if (!fromSeries.missing.length) {
    const wrap = composeWrapup({
      date,
      series,
      session: fromSeries.session,
      config,
      sectors,
      glossary,
      midday: middayRaw,
      source: first.source,
    });
    const wrapOut = path.join(path.dirname(out), `${date}.wrapup.json`);
    const wrapText = previewWrapup(wrap);
    await writeJson(wrapOut, wrap);
    wrapNote = `\n\n${wrapText}`;
    console.log(`${dry ? 'DRY RUN: wrote' : 'wrote'} ${path.relative(root, wrapOut)}`);
  }

  console.log(`${dry ? 'DRY RUN: wrote' : 'wrote'} ${path.relative(root, out)} (data level: ${dataLevel}, ${first.source})\n`);
  console.log(text + wrapNote);
  await summary(`### Harbor Now ${date}${dry ? ' (dry run, not published)' : ''}\n\n\`\`\`\n${text}${wrapNote}\n\`\`\``);
  await output({ status: dry ? 'dry-run' : 'written', date, file: path.relative(root, out) });
}

main().catch(async (e) => {
  console.error(`Harbor Now publisher failed: ${e.message}`);
  await summary(`### Harbor Now publisher failed\n\n${e.message}`);
  process.exit(1);
});
