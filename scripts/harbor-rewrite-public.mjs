#!/usr/bin/env node
/**
 * Rewrite crowd / public-pros / Sentiment wording in a built Harbor Now folder
 * or a today-in-the-harbor data folder.
 *
 *   node scripts/harbor-rewrite-public.mjs <dir> [--data <repo-root>]
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadVolatilityByDate,
  rewriteCrowdMood,
  rewriteHarborHtml,
  surfaceNoiseForDate,
  surfaceNoiseFromVolatility,
  surfaceNoiseLine,
} from '../src/harbor-surface-noise.mjs';

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

function dateFromPath(file) {
  const m = file.match(/(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

export async function rewritePublicTree(dir, { dataRoot } = {}) {
  const volatilityByDate = dataRoot ? await loadVolatilityByDate(dataRoot) : {};
  let changed = 0;
  for await (const file of walk(dir)) {
    if (!/\.(html|md)$/.test(file)) continue;
    if (file.endsWith('.md') && !/\d{4}-\d{2}-\d{2}-(overnight|midday|rollup)\.md$/.test(file)) continue;
    const raw = await readFile(file, 'utf8');
    const date = dateFromPath(file);
    let state = date ? surfaceNoiseForDate(date, volatilityByDate) : 'quiet';
    if (file.endsWith('.html')) {
      const swell = raw.match(/The weather \(calm or stormy, per the swell\)[^<]*/);
      if (swell) state = surfaceNoiseFromVolatility(swell[0]);
      const next = rewriteHarborHtml(raw, state);
      if (next !== raw) {
        await writeFile(file, next);
        changed += 1;
      }
    } else {
      let next = rewriteCrowdMood(raw, state);
      if (!/^\*\*Surface Noise:\*\*/m.test(next) && /today-in-the-harbor|overnight|midday|rollup/.test(file)) {
        next = `${next.trim()}\n\n${surfaceNoiseLine(state)}\n`;
      }
      if (next !== raw) {
        await writeFile(file, next.endsWith('\n') ? next : `${next}\n`);
        changed += 1;
      }
    }
  }
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  const dataFlag = process.argv.indexOf('--data');
  const dataRoot = dataFlag > 0 ? process.argv[dataFlag + 1] : undefined;
  if (!dir) {
    console.error('usage: harbor-rewrite-public.mjs <dir> [--data <repo-root>]');
    process.exit(1);
  }
  const changed = await rewritePublicTree(path.resolve(dir), { dataRoot });
  console.log(`rewrote ${changed} file(s) in ${dir}`);
}
