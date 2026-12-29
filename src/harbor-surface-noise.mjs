/**
 * Public Harbor Now wording for Surface Noise.
 * The line is only one of: getting started, ending, quiet.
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

export function surfaceNoiseLine(state) {
  const clean = SURFACE_NOISE_STATES.includes(state) ? state : 'quiet';
  return `**Surface Noise:** ${clean}`;
}

export function surfaceNoiseFromVolatility(text) {
  const t = String(text || '').toLowerCase();
  if (/turned stormy|turned choppy|jumped|rising|getting started/.test(t)) return 'getting started';
  if (/turned much calmer|turned calmer|eased|easing|ending/.test(t)) return 'ending';
  return 'quiet';
}

export function rewriteCrowdMood(text, state = 'quiet') {
  const line = surfaceNoiseLine(state);
  let t = String(text || '');
  t = t.replace(CROWD_LINE, line);
  t = t.replace(PROS_LINE, line);
  t = t.replace(SURFACE_LINE, line);
  t = t.replace(/([^\n])\n(\*\*Surface Noise:\*\*)/g, '$1\n\n$2');
  t = t.replace(/(\*\*Surface Noise:\*\*[^\n]*)\n([^\n])/g, '$1\n\n$2');
  return t;
}

export function rewriteHarborHtml(html, state = 'quiet') {
  const clean = SURFACE_NOISE_STATES.includes(state) ? state : 'quiet';
  let t = String(html || '');
  t = t.replace(CROWD_HTML, `<p><strong>Surface Noise:</strong> ${clean}</p>`);
  t = t.replace(SURFACE_HTML, `<p><strong>Surface Noise:</strong> ${clean}</p>`);
  t = t.replace(SENTIMENT_HTML, `<div><dt>Surface Noise</dt><dd>${clean}</dd></div>`);
  t = t.replace(/The public is [^<]*the pros are [^<]*/gi, `Surface Noise: ${clean}`);
  return t;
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
  const dates = Object.keys(volatilityByDate).sort();
  const prior = dates.filter((d) => d <= date).at(-1);
  return surfaceNoiseFromVolatility(prior ? volatilityByDate[prior] : '');
}
