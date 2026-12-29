#!/usr/bin/env node
/**
 * Copy Harbor Now data from this branch (main) into a checkout of site/keelwise-mirror, so the
 * Keelwise Trading build can show the same edition. Used by .github/workflows/harbor-kw-publish.yml.
 *
 *   node scripts/harbor-kw-sync.mjs --from <main checkout> --to <keelwise checkout> --date YYYY-MM-DD
 *
 * What is copied (nothing is ever deleted, and no page wording is touched):
 *   - data/harbor/<file>             every file the target does not have yet, plus every file dated on
 *                                    or after --date (that day's data, wrap-up, midday files), so a
 *                                    missed day catches up and today's files are always refreshed
 *   - data/today-in-the-harbor/*.md  the same rule, README.md excluded
 *   - data/market-watchlist-brief/*.md  the same rule, README.md excluded (daily Market & Watchlist Brief)
 * Files dated before --date that the target already has are left exactly as they are.
 * Prints one "copied <path>" line per file and a final summary.
 */
import { readdir, readFile, writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rewriteCrowdMood, surfaceNoiseForDate, loadVolatilityByDate } from '../src/harbor-surface-noise.mjs';

const DATED = /^(\d{4}-\d{2}-\d{2})/;
const exists = (p) => access(p).then(() => true, () => false);

export async function syncHarborData({ from, to, date }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new Error('bad --date "' + date + '"');
  const copied = [];
  const volatilityByDate = await loadVolatilityByDate(from);
  const folders = [
    { dir: path.join('data', 'harbor'), accept: () => true },
    { dir: path.join('data', 'today-in-the-harbor'), accept: (n) => n.endsWith('.md') && n !== 'README.md' },
    { dir: path.join('data', 'market-watchlist-brief'), accept: (n) => n.endsWith('.md') && n !== 'README.md' },
  ];
  for (const { dir, accept } of folders) {
    let names;
    try {
      names = (await readdir(path.join(from, dir), { withFileTypes: true })).filter((e) => e.isFile()).map((e) => e.name);
    } catch {
      continue;
    }
    for (const name of names.sort()) {
      if (!accept(name)) continue;
      const m = DATED.exec(name);
      if (!m) continue;
      const src = path.join(from, dir, name);
      const dst = path.join(to, dir, name);
      const present = await exists(dst);
      if (present && m[1] < date) continue;
      let body = await readFile(src);
      if (name.endsWith('.md') && (dir.endsWith('today-in-the-harbor') || dir.endsWith('market-watchlist-brief'))) {
        const rewritten = rewriteCrowdMood(body.toString('utf8'), surfaceNoiseForDate(m[1], volatilityByDate));
        body = Buffer.from(rewritten.endsWith('\n') ? rewritten : `${rewritten}\n`);
      }
      if (present && Buffer.compare(body, await readFile(dst)) === 0) continue;
      await mkdir(path.dirname(dst), { recursive: true });
      await writeFile(dst, body);
      copied.push(path.join(dir, name).split(path.sep).join('/'));
    }
  }
  return copied;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k) => {
    const i = process.argv.indexOf('--' + k);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const from = arg('from');
  const to = arg('to');
  const date = arg('date');
  if (!from || !to || !date) throw new Error('usage: harbor-kw-sync.mjs --from <dir> --to <dir> --date YYYY-MM-DD');
  const copied = await syncHarborData({ from: path.resolve(from), to: path.resolve(to), date });
  for (const c of copied) console.log('copied ' + c);
  console.log('sync: ' + copied.length + ' file(s) copied into the Keelwise Trading branch for ' + date);
}
