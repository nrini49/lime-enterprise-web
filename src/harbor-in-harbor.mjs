/**
 * "Today in the harbor" — three human-written editions per weekday, rendered
 * into the Harbor Now page from finished markdown files.
 *
 * Source (Gump drops one file per slot):
 *   data/today-in-the-harbor/YYYY-MM-DD-overnight.md
 *   data/today-in-the-harbor/YYYY-MM-DD-midday.md
 *   data/today-in-the-harbor/YYYY-MM-DD-rollup.md
 *
 * The build reads only those finished files. Drafts and market-numbers stay
 * out of this folder. Built copies are written to
 * harbor-now/today-in-the-harbor/ so an FTPS upload of harbor-now/ takes them
 * live. Empty slots are omitted from the page.
 */
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import {
  loadVolatilityByDate,
  rewriteCrowdMood,
  scrubPublicCopy,
  surfaceNoiseForDate,
  surfaceNoiseLine,
} from './harbor-surface-noise.mjs';

export const IN_HARBOR_DIR = path.join('data', 'today-in-the-harbor');
export const IN_HARBOR_PUBLIC_DIR = 'today-in-the-harbor';

export const IN_HARBOR_SLOTS = Object.freeze([
  {
    id: 'overnight',
    file: 'overnight',
    title: 'Overnight in the harbor',
    time: '8:30 AM ET',
    anchor: 'overnight-in-the-harbor',
  },
  {
    id: 'midday',
    file: 'midday',
    title: 'Midday in the harbor',
    time: '12:30 PM ET',
    anchor: 'midday-in-the-harbor',
  },
  {
    id: 'rollup',
    file: 'rollup',
    title: 'Today in the harbor',
    time: '4:30 PM ET',
    anchor: 'today-in-the-harbor-rollup',
  },
]);

const SLOT_BY_FILE = Object.fromEntries(IN_HARBOR_SLOTS.map((s) => [s.file, s]));

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** Fund symbols that must not appear in public in-harbor copy. */
const FUND_SYMBOLS =
  /\b(SPY|QQQ|DIA|IWM|VIX|SH|SDS|SPXU|SQQQ|PSQ|TLT|IEF|SHY|GLD|SLV|GDX|GDXJ|UUP|UDN|VXX|UVXY|XLE|XLV|XLK|XLF|XLI|XLY|XLP|XLU|XLRE|XLB|XLC|SMH|BITO|IBIT|FBTC)\b/;

const DOLLAR_AMOUNT =
  /\$\s?\d|\b\d+(?:,\d{3})+(?:\.\d+)?\s*(?:dollars?|cents?)?\b|\b\d+\.\d{2}\s*(?:dollars?|cents)\b|\b\d+\s*(?:dollars?|cents)\b/i;

// Names are split so this file itself does not contain the public denylist words.
const BANNED_STACK = new RegExp(
  ['Interactive ' + 'Brokers', String.raw`\bI` + 'B\\b', 'Ver' + 'cel', 'Red' + 'is', 'Up' + 'stash'].join('|'),
  'i',
);

const PAPER = /\bpaper\b/i;

const TASTYTRADE_CAPS = /\bTastytrade\b|\bTastyTrade\b|\bTASTYTRADE\b/;

export class InHarborCopyError extends Error {}

/**
 * Drop an internal SAMPLE / notes preamble so only the public note remains.
 * If a file starts with a `# SAMPLE` or "internal" header, keep from the
 * first `##` heading onward.
 */
export function publicMarkdown(raw, { surfaceNoise } = {}) {
  let t = String(raw).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const heading = t.search(/^##\s/m);
  if (heading > 0 && /SAMPLE|internal|Gump writes|Rules:/i.test(t.slice(0, heading))) {
    t = t.slice(heading);
  }
  t = t.trim();
  // The page already has one risk note at the top; drop leftover closers from an edition file.
  t = t.replace(/\n+(?:\*[^*\n]*History, not advice\.?\*|History, not advice\.?)\s*$/i, '');
  t = t.replace(/\n+\*?Want the bigger picture\?[\s\S]*$/i, '');
  t = t.replace(/\s*History, not advice\.?/gi, '').trim();
  const existing = t.match(/^\*\*Surface Noise:\*\*\s*(getting started|ending|quiet)\s*$/m);
  const state = surfaceNoise || (existing ? existing[1] : 'quiet');
  t = rewriteCrowdMood(t, state);
  if (surfaceNoise && !/^\*\*Surface Noise:\*\*/m.test(t)) t = `${t}\n\n${surfaceNoiseLine(state)}`;
  return scrubPublicCopy(t);
}

/** Escape text, then apply **bold** and *italic*. */
export function inlineMarkdown(s) {
  const parts = String(s).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts
    .map((part) => {
      const bold = part.match(/^\*\*([^*]+)\*\*$/);
      if (bold) return `<strong>${esc(bold[1])}</strong>`;
      const em = part.match(/^\*([^*]+)\*$/);
      if (em) return `<em>${esc(em[1])}</em>`;
      return esc(part);
    })
    .join('');
}

/** A small, safe markdown-to-HTML for these short notes (headings, paragraphs, emphasis). */
export function renderMarkdown(md, { skipHeading = '' } = {}) {
  const blocks = publicMarkdown(md)
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  return blocks
    .map((block) => {
      const h2 = block.match(/^##\s+(.+)$/s);
      if (h2) {
        const title = h2[1].replace(/\n/g, ' ');
        if (skipHeading && title.toLowerCase().startsWith(skipHeading.toLowerCase())) return '';
        return `<h3 class="hn-in-harbor__heading">${inlineMarkdown(title)}</h3>`;
      }
      const h3 = block.match(/^###\s+(.+)$/s);
      if (h3) return `<h4 class="hn-in-harbor__heading">${inlineMarkdown(h3[1].replace(/\n/g, ' '))}</h4>`;
      const lines = block.split('\n').map((l) => l.trim());
      if (lines.every((l) => /^[-*]\s+/.test(l))) {
        const items = lines
          .map((l) => `<li>${inlineMarkdown(l.replace(/^[-*]\s+/, ''))}</li>`)
          .join('');
        const cls = lines.length >= 7 ? 'ticks hn-list list-groups-of-3' : 'ticks hn-list';
        return `<ul class="${cls}">${items}</ul>`;
      }
      return `<p>${inlineMarkdown(lines.join(' '))}</p>`;
    })
    .join('\n');
}

export function checkInHarborCopy(text, file = 'edition') {
  const problems = [];
  if (DOLLAR_AMOUNT.test(text)) problems.push('dollar amounts are not allowed');
  const tickers = text.match(new RegExp(FUND_SYMBOLS, 'g'));
  if (tickers) problems.push(`fund names are not allowed (${[...new Set(tickers)].join(', ')})`);
  if (BANNED_STACK.test(text)) problems.push('internal service or broker names are not allowed');
  if (PAPER.test(text)) problems.push('say "practice mode", never "paper"');
  if (TASTYTRADE_CAPS.test(text)) problems.push('tastytrade is always lowercase');
  if (problems.length) {
    throw new InHarborCopyError(`${file}: ${problems.join('; ')}.`);
  }
}

const FILE_RE = /^(\d{4}-\d{2}-\d{2})-(overnight|midday|rollup)\.md$/;

export async function loadInHarbor(root) {
  const dir = path.join(root, IN_HARBOR_DIR);
  let names;
  try {
    names = await readdir(dir);
  } catch (e) {
    if (e.code === 'ENOENT') return {};
    throw e;
  }
  const volatilityByDate = await loadVolatilityByDate(root);
  const out = {};
  for (const name of names.sort()) {
    const m = name.match(FILE_RE);
    if (!m) continue;
    const date = m[1];
    const slot = SLOT_BY_FILE[m[2]];
    const file = path.join(IN_HARBOR_DIR, name);
    const raw = await readFile(path.join(root, file), 'utf8');
    const md = publicMarkdown(raw, { surfaceNoise: surfaceNoiseForDate(date, volatilityByDate) });
    if (!md) continue;
    checkInHarborCopy(md, file);
    if (!out[date]) out[date] = { date, slots: {} };
    out[date].slots[slot.id] = {
      ...slot,
      markdown: md,
      html: renderMarkdown(md, { skipHeading: slot.title }),
      text: md,
    };
  }
  return out;
}

export function latestInHarborDate(byDate) {
  const dates = Object.keys(byDate)
    .filter((d) => IN_HARBOR_SLOTS.some((s) => byDate[d].slots[s.id]))
    .sort();
  return dates.at(-1) || null;
}

export function inHarborDates(byDate) {
  return Object.keys(byDate)
    .filter((d) => IN_HARBOR_SLOTS.some((s) => byDate[d].slots[s.id]))
    .sort();
}

export function renderInHarborPanel(date, byDate, { openSlots = true } = {}) {
  const day = byDate[date];
  if (!day) return '';
  const articles = IN_HARBOR_SLOTS.map((slot) => {
    const item = day.slots[slot.id];
    if (!item) return '';
    return `
            <article class="hn-in-harbor__slot" data-harbor-slot="${slot.id}" id="${slot.anchor}">
              <header class="hn-in-harbor__slot-head">
                <h3 class="hn-in-harbor__name">${esc(slot.title)}</h3>
                <p class="label hn-in-harbor__time">${esc(slot.time)}</p>
              </header>
              <div class="hn-in-harbor__body">
              ${item.html}
              </div>
            </article>`;
  }).filter(Boolean);
  if (!articles.length) return '';
  void openSlots;
  return `
          <section class="panel hn-panel hn-in-harbor hover-panel" id="today-in-the-harbor" data-harbor-in-harbor data-date="${esc(date)}">
            <div class="panel__head hover-panel__heading">
              <h2 class="hn-title">Today in the harbor</h2>
              <p class="flag"><time datetime="${esc(date)}">${esc(longDate(date))}</time></p>
            </div>
            <div class="hover-panel__body">
            ${articles.join('')}
            </div>
          </section>`;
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

export function renderInHarborArchiveLinks(date, byDate) {
  const day = byDate[date];
  if (!day) return '';
  const links = IN_HARBOR_SLOTS.filter((s) => day.slots[s.id]).map(
    (s) =>
      `<a class="hn-arch__slot" href="/harbor-now/${date}/#${s.anchor}">${esc(s.title)}</a>`,
  );
  if (!links.length) return '';
  return `<p class="hn-arch__slots">${links.join('')}</p>`;
}

/** Copy finished markdown into the FTPS-deployed harbor-now/ folder. */
export async function copyInHarborFiles(root, outDir) {
  const dir = path.join(root, IN_HARBOR_DIR);
  let names;
  try {
    names = await readdir(dir);
  } catch (e) {
    if (e.code === 'ENOENT') return;
    throw e;
  }
  const dest = path.join(outDir, IN_HARBOR_PUBLIC_DIR);
  const volatilityByDate = await loadVolatilityByDate(root);
  let wrote = false;
  for (const name of names) {
    const m = name.match(FILE_RE);
    if (!m) continue;
    if (!wrote) {
      await mkdir(dest, { recursive: true });
      wrote = true;
    }
    const raw = await readFile(path.join(dir, name), 'utf8');
    const md = publicMarkdown(raw, { surfaceNoise: surfaceNoiseForDate(m[1], volatilityByDate) });
    await writeFile(path.join(dest, name), md.endsWith('\n') ? md : `${md}\n`);
  }
}
