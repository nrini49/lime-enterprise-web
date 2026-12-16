#!/usr/bin/env node
/**
 * Gate for the Keelwise Trading Harbor Now output, run before anything is uploaded.
 *
 *   node scripts/harbor-kw-check.mjs --site <built keelwise output> --kw <keelwise checkout> --date YYYY-MM-DD [--midday]
 *
 * Fails (exit 1) when:
 *   - the checkout has no data for the date (close: data/harbor/<date>.data.json;
 *     midday: data/harbor/<date>.midday.json, or that day's midday, overnight or
     rollup file in data/today-in-the-harbor/)
 *   - harbor-now/index.html or harbor-now/<date>/index.html is missing from the build
 *   - the visible words on any harbor-now page show "Rosie", "paper", "old", "stale",
 *     or "Keelwise" without "Trading" after it
 * Nothing is uploaded when this fails.
 */
import { readdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const exists = (p) => access(p).then(() => true, () => false);

export const NEVER = {
  Rosie: /\bRosie/i,
  paper: /\bpaper\b/i,
  old: /\bold\b/i,
  stale: /\bstale\b/i,
  'Keelwise without Trading': /Keelwise(?! Trading)/,
};

export function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ');
}

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

export async function checkKeelwiseHarbor({ site, kw, date, midday = false }) {
  const problems = [];
  const data = path.join(kw, 'data', 'harbor');
  if (midday) {
    const ok = (await exists(path.join(data, date + '.midday.json'))) || (await exists(path.join(kw, 'data', 'today-in-the-harbor', date + '-midday.md'))) || (await exists(path.join(kw, 'data', 'today-in-the-harbor', date + '-overnight.md'))) || (await exists(path.join(kw, 'data', 'today-in-the-harbor', date + '-rollup.md')));
    if (!ok) problems.push('no ' + date + ' midday data in the Keelwise Trading branch');
  } else if (!(await exists(path.join(data, date + '.data.json')))) {
    problems.push('no data/harbor/' + date + '.data.json in the Keelwise Trading branch');
  }
  const hn = path.join(site, 'harbor-now');
  if (!(await exists(path.join(hn, 'index.html')))) problems.push('the build has no harbor-now/index.html');
  if (!(await exists(path.join(hn, date, 'index.html')))) problems.push('the build has no harbor-now/' + date + '/index.html');
  if (await exists(hn)) {
    for await (const file of walk(hn)) {
      if (!/\.(html|md)$/.test(file)) continue;
      const text = visibleText(await readFile(file, 'utf8'));
      for (const [label, re] of Object.entries(NEVER)) {
        const m = re.exec(text);
        if (m) {
          const rel = path.relative(site, file).split(path.sep).join('/');
          problems.push(rel + ': shows "' + label + '" near: ' + text.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, ' ').trim());
        }
      }
    }
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k) => {
    const i = process.argv.indexOf('--' + k);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const site = arg('site');
  const kw = arg('kw');
  const date = arg('date');
  if (!site || !kw || !date) throw new Error('usage: harbor-kw-check.mjs --site <dir> --kw <dir> --date YYYY-MM-DD [--midday]');
  const problems = await checkKeelwiseHarbor({ site: path.resolve(site), kw: path.resolve(kw), date, midday: process.argv.includes('--midday') });
  if (problems.length) {
    for (const p of problems) console.log('::error::Keelwise Trading Harbor Now check: ' + p);
    process.exit(1);
  }
  console.log('check: the Keelwise Trading harbor-now build for ' + date + ' is complete and clean');
}
