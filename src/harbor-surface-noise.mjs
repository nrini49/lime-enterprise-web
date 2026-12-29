/**
 * Public Harbor Now wording for Surface Noise and the shared copy scrubber.
 * The Surface Noise line is only one of: getting started, ending, quiet.
 * The state is computed once per edition date from that day's close, or the
 * latest earlier close when the day has no close file yet.
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export const SURFACE_NOISE_STATES = Object.freeze(['getting started', 'ending', 'quiet']);

const CROWD_LINE =
  /^\s*(?:\*\*)?(?:The crowd's mood|Crowd mood|Public(?:\s*\/\s*|\s+and\s+)pros(?:\s+sentiment)?)(?:\*\*)?:.*$/gim;
const PROS_LINE = /^\s*(?:\*\*)?The public is\b.*\bthe pros are\b.*$/gim;
const SURFACE_LINE = /^\s*(?:\*\*)?Surface Noise(?:\*\*)?:\s*.*$/gim;
const SENTIMENT_HTML =
  /<div><dt>Sentiment<\/dt><dd>[\s\S]*?<\/dd><\/div>/g;
const CROWD_HTML =
  /<p><strong>(?:The crowd's mood|Crowd mood|Public(?:\s*\/\s*|\s+and\s+)pros(?:\s+sentiment)?):<\/strong>[\s\S]*?<\/p>/gi;
const SURFACE_HTML = /<p><strong>Surface Noise:<\/strong>\s*[^<]*<\/p>/gi;
const SURFACE_DT = /<div><dt>Surface Noise<\/dt><dd>[^<]*<\/dd><\/div>/g;

const PHRASE_SWAPS = [
  [/shows the market's mood in seven colors/gi, 'shows Harbor Tide and Surface Noise in seven colors'],
  [/The weather describes the mood of the day/gi, 'The weather describes Surface Noise for the day'],
  [/Mood before numbers\./g, 'Weather before numbers.'],
  [/bond-market mood/gi, 'bond-market weather'],
  [/the market mood grew brighter/gi, 'Harbor Tide firmed'],
  [/afternoon mood/gi, 'afternoon weather'],
  [/split mood/gi, 'split reading'],
  [/cool the mood/gi, 'cool the session'],
  [/how the crowd reacts/gi, 'how Surface Noise moves'],
  [/crowd behavior/gi, 'Surface Noise'],
  [/Reading the crowd calmly/gi, 'Reading Surface Noise calmly'],
  [/consumer sentiment reading/gi, 'consumer survey reading'],
  [/consumer sentiment/gi, 'consumer survey'],
  [/holiday sentiment/gi, 'holiday trading'],
  [/chip sentiment/gi, 'chip commentary'],
  [/broad sentiment/gi, 'broad buying'],
  [/positive chip sentiment/gi, 'positive chip commentary'],
  [/\bsentiment\b/gi, 'reading'],
  [/\bmood\b/gi, 'weather'],
  [/\bcrowd\b/gi, 'Surface Noise'],
];

export function surfaceNoiseLine(state) {
  const clean = SURFACE_NOISE_STATES.includes(state) ? state : 'quiet';
  return `**Surface Noise:** ${clean}`;
}

export function surfaceNoiseFromVolatility(text) {
  const t = String(text || '').toLowerCase();
  if (/turned stormy|turned choppy|jumped|getting started/.test(t)) return 'getting started';
  if (/turned much calmer|turned calmer|eased|easing|ending/.test(t)) return 'ending';
  return 'quiet';
}

export function replaceEmdashes(text) {
  return String(text || '')
    .replace(/\s+—\s+/g, ', ')
    .replace(/—/g, ', ');
}

export function scrubPublicCopy(text) {
  let t = String(text || '');
  for (const [re, to] of PHRASE_SWAPS) t = t.replace(re, to);
  t = replaceEmdashes(t);
  t = t.replace(/[ \t]{2,}/g, ' ');
  t = t.replace(/,\s*,/g, ',');
  return t;
}

export function rewriteCrowdMood(text, state = 'quiet') {
  const line = surfaceNoiseLine(state);
  let t = String(text || '');
  t = t.replace(CROWD_LINE, line);
  t = t.replace(PROS_LINE, line);
  t = t.replace(SURFACE_LINE, line);
  t = t.replace(/([^\n])\n(\*\*Surface Noise:\*\*)/g, '$1\n\n$2');
  t = t.replace(/(\*\*Surface Noise:\*\*[^\n]*)\n([^\n])/g, '$1\n\n$2');
  return scrubPublicCopy(t);
}

export function rewriteHarborHtml(html, state = 'quiet') {
  const clean = SURFACE_NOISE_STATES.includes(state) ? state : 'quiet';
  let t = String(html || '');
  t = t.replace(CROWD_HTML, `<p><strong>Surface Noise:</strong> ${clean}</p>`);
  t = t.replace(SURFACE_HTML, `<p><strong>Surface Noise:</strong> ${clean}</p>`);
  t = t.replace(SENTIMENT_HTML, `<div><dt>Surface Noise</dt><dd>${clean}</dd></div>`);
  t = t.replace(SURFACE_DT, `<div><dt>Surface Noise</dt><dd>${clean}</dd></div>`);
  t = t.replace(/The public is [^<]*the pros are [^<]*/gi, `Surface Noise: ${clean}`);
  return scrubPublicCopy(t);
}

function replaceDatedBlock(html, openRe, dateIndex, volatilityByDate) {
  return html.replace(openRe, (full, ...args) => {
    const date = args[dateIndex];
    const state = surfaceNoiseForDate(date, volatilityByDate);
    return rewriteHarborHtml(full, state);
  });
}

export function rewriteHarborPage(html, { date, volatilityByDate = {} } = {}) {
  let t = String(html || '');
  if (date) return rewriteHarborHtml(t, surfaceNoiseForDate(date, volatilityByDate));

  t = replaceDatedBlock(
    t,
    /<section\b[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>[\s\S]*?<\/section>/gi,
    0,
    volatilityByDate,
  );
  t = t.replace(
    /(<[^>]*data-harbor-date[^>]*>[\s\S]*?<time datetime="(\d{4}-\d{2}-\d{2})">[\s\S]*?<\/(?:div|section)>)/gi,
    (full, _block, closeDate) => rewriteHarborHtml(full, surfaceNoiseForDate(closeDate, volatilityByDate)),
  );
  t = t.replace(
    /(<[^>]*data-report-asof[^>]*>[\s\S]*?<time datetime="(\d{4}-\d{2}-\d{2})">[\s\S]*?<\/(?:div|section)>)/gi,
    (full, _block, closeDate) => rewriteHarborHtml(full, surfaceNoiseForDate(closeDate, volatilityByDate)),
  );
  return scrubPublicCopy(t);
}

export async function loadVolatilityByDate(root) {
  const dir = path.join(root, 'data', 'harbor');
  const out = {};
  let names = [];
  try {
    names = await readdir(dir);
  } catch (e) {
    if (e.code === 'ENOENT') return out;
    throw e;
  }
  for (const name of names) {
    const m = name.match(/^(\d{4}-\d{2}-\d{2})\.data\.json$/);
    if (!m) continue;
    try {
      const raw = JSON.parse(await readFile(path.join(dir, name), 'utf8'));
      out[m[1]] = raw?.weather?.volatility || '';
    } catch {
      out[m[1]] = '';
    }
  }
  return out;
}

export function surfaceNoiseForDate(date, volatilityByDate = {}) {
  if (!date) return 'quiet';
  if (volatilityByDate[date]) return surfaceNoiseFromVolatility(volatilityByDate[date]);
  const dates = Object.keys(volatilityByDate).sort();
  const prior = dates.filter((d) => d < date).at(-1);
  return surfaceNoiseFromVolatility(prior ? volatilityByDate[prior] : '');
}
