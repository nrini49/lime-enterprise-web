/**
 * "Market & Watchlist Brief" — the daily morning / afternoon market and watchlist
 * write-up, shown on Harbor Now as one collapsible hover panel (Noal, 2026-12-19 6:34 AM ET:
 * "It needs to go in a panel that's collapsible ... And that information will change day to day.").
 *
 * Source: one finished, public-safe markdown file per slot:
 *   data/market-watchlist-brief/YYYY-MM-DD-morning.md     (after the ~8 AM ET digest)
 *   data/market-watchlist-brief/YYYY-MM-DD-afternoon.md   (after the ~3 PM ET digest)
 *
 * File shape (plain markdown, same small renderer as Today in the harbor):
 *   ## Market & Watchlist Brief: Friday, December 18 (afternoon)
 *   Teaser: One short sentence shown under the title while the panel is collapsed.
 *
 *   **Section label:** paragraph ...
 *
 * The newest file (latest date; afternoon beats morning on the same date) fills the
 * panel on harbor-now/index.html. Earlier briefs stay readable on their own day's
 * page, harbor-now/<date>/, so the panel refreshes day to day with no code change.
 * Finished files are copied to harbor-now/market-watchlist-brief/ so an FTPS upload
 * of harbor-now/ carries them. With no files, the panel is left out entirely.
 *
 * The panel follows the site-wide pattern: shared .hover-panel markup, collapsed by
 * default, opens on mouse rollover or keyboard focus, tap to open on phones, no caret.
 * The title, date and one-sentence teaser sit in the heading, so they stay visible
 * while the panel is collapsed.
 */
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { renderMarkdown, checkInHarborCopy } from './harbor-in-harbor.mjs';

export const BRIEF_DIR = path.join('data', 'market-watchlist-brief');
export const BRIEF_PUBLIC_DIR = 'market-watchlist-brief';
export const BRIEF_TITLE = 'Market & Watchlist Brief';

export const BRIEF_SLOTS = Object.freeze([
  { id: 'morning', label: 'Morning brief', order: 0 },
  { id: 'afternoon', label: 'Afternoon brief', order: 1 },
]);
const SLOT_BY_ID = Object.fromEntries(BRIEF_SLOTS.map((s) => [s.id, s]));
const FILE_RE = /^(\d{4}-\d{2}-\d{2})-(morning|afternoon)\.md$/;

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** Outside sources and people never appear on public Keelwise Trading pages. */
const OUTSIDE_SOURCE = /seeking\s*alpha|\bSA\b|\bSAE\b/i;

/** Stock symbols: Harbor Now names companies ("Micron", "Nvidia"), never tickers. */
const TICKER = /\((?:[A-Z]{1,5})\)|\b(?:MU|NVDA|AVGO|TSLA|AMZN|GS|AAPL|MSFT|GOOGL|PLTR|SCHG|SNOW|NU|QCOM|JPM|BAC|HYG|CRM|SMCI|ORCL|AMD|INTC|NKE|META|NFLX)\b/;

export class DailyBriefCopyError extends Error {}

export function checkDailyBriefCopy(text, file = 'brief') {
  checkInHarborCopy(text, file); // dollars, fund symbols, broker/service names, "paper", tastytrade caps
  const problems = [];
  if (OUTSIDE_SOURCE.test(text)) problems.push('outside source names are not allowed; write in the Keelwise Trading voice');
  const tickers = text.match(new RegExp(TICKER, 'g'));
  if (tickers) problems.push(`use company names, not stock symbols (${[...new Set(tickers)].join(', ')})`);
  if (/\b(late|not ready|missing|failed)\b/i.test(text)) problems.push('keep the wording uplifting (no late / not ready / missing / failed)');
  if (problems.length) throw new DailyBriefCopyError(`${file}: ${problems.join('; ')}.`);
}

/** Split a brief into its teaser line and the body markdown. */
export function splitBrief(raw) {
  const text = String(raw).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
  let teaser = '';
  const body = text
    .split('\n')
    .filter((line) => {
      const m = line.match(/^\s*Teaser:\s*(.+)$/i);
      if (m && !teaser) {
        teaser = m[1].trim();
        return false;
      }
      return true;
    })
    .join('\n')
    .trim();
  return { teaser, body };
}

export async function loadDailyBriefs(root) {
  const dir = path.join(root, BRIEF_DIR);
  let names;
  try {
    names = await readdir(dir);
  } catch (e) {
    if (e.code === 'ENOENT') return {};
    throw e;
  }
  const out = {};
  for (const name of names.sort()) {
    const m = name.match(FILE_RE);
    if (!m) continue;
    const [, date, slotId] = m;
    const raw = await readFile(path.join(dir, name), 'utf8');
    const { teaser, body } = splitBrief(raw);
    if (!body) continue;
    checkDailyBriefCopy(`${teaser}\n${body}`, path.join(BRIEF_DIR, name));
    if (!out[date]) out[date] = { date, slots: {} };
    out[date].slots[slotId] = {
      ...SLOT_BY_ID[slotId],
      teaser,
      markdown: body,
      html: renderMarkdown(body, { skipHeading: BRIEF_TITLE }),
    };
  }
  return out;
}

const slotList = (day) => BRIEF_SLOTS.filter((s) => day?.slots[s.id]).map((s) => day.slots[s.id]);

/** The newest brief across all dates: latest date, and afternoon over morning. */
export function latestDailyBrief(byDate) {
  const dates = Object.keys(byDate).filter((d) => slotList(byDate[d]).length).sort();
  const date = dates.at(-1);
  if (!date) return null;
  const slots = slotList(byDate[date]);
  return { date, slot: slots.at(-1) };
}

export function dailyBriefDates(byDate) {
  return Object.keys(byDate).filter((d) => slotList(byDate[d]).length).sort();
}

function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function teaserFor(slot) {
  if (slot.teaser) return slot.teaser;
  const first = slot.markdown
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .find((b) => b && !/^#/.test(b));
  const plain = String(first || '').replace(/\*\*?/g, '').replace(/\s+/g, ' ');
  const sentence = plain.match(/^.*?[.!?](?=\s|$)/);
  return (sentence ? sentence[0] : plain).trim();
}

function panel({ date, slots, open }) {
  const current = slots.at(-1);
  const earlier = slots.slice(0, -1);
  // Earlier brief of the same day stays in the opened body, plainly, with no extra click.
  const earlierHtml = earlier
    .map(
      (e) => `
              <article class="hn-daily-brief__earlier" data-daily-brief-earlier="${e.id}">
                <h3 class="hn-in-harbor__name">${esc(e.label)}</h3>
                ${e.html}
              </article>`,
    )
    .join('');
  void open;
  return `
          <section class="panel hn-panel hn-daily-brief hover-panel" id="market-watchlist-brief" data-harbor-daily-brief data-date="${esc(date)}" data-slot="${esc(current.id)}">
            <div class="panel__head hover-panel__heading">
              <h2 class="hn-title">${esc(BRIEF_TITLE)}</h2>
              <p class="flag"><time datetime="${esc(date)}">${esc(longDate(date))}</time> · ${esc(current.label)}</p>
              <p class="hn-daily-brief__teaser">${esc(teaserFor(current))}</p>
            </div>
            <div class="hover-panel__body">
              <div class="hn-daily-brief__body hn-in-harbor__body">
              ${current.html}
              </div>${earlierHtml}
            </div>
          </section>`;
}

/** harbor-now/index.html: the newest brief. */
export function renderLatestDailyBriefPanel(byDate) {
  const latest = latestDailyBrief(byDate);
  if (!latest) return '';
  return panel({ date: latest.date, slots: slotList(byDate[latest.date]) });
}

/** harbor-now/<date>/index.html: that day's brief(s), when any exist. */
export function renderDailyBriefPanelForDate(date, byDate) {
  const slots = slotList(byDate[date]);
  if (!slots.length) return '';
  return panel({ date, slots });
}

/** Copy finished brief files into the FTPS-deployed harbor-now/ folder. */
export async function copyDailyBriefFiles(root, outDir) {
  const dir = path.join(root, BRIEF_DIR);
  let names;
  try {
    names = await readdir(dir);
  } catch (e) {
    if (e.code === 'ENOENT') return;
    throw e;
  }
  const dest = path.join(outDir, BRIEF_PUBLIC_DIR);
  let wrote = false;
  for (const name of names) {
    if (!FILE_RE.test(name)) continue;
    if (!wrote) {
      await mkdir(dest, { recursive: true });
      wrote = true;
    }
    await writeFile(path.join(dest, name), await readFile(path.join(dir, name), 'utf8'));
  }
}
