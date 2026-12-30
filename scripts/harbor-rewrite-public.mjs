#!/usr/bin/env node
/**
 * Rewrite crowd / mood / sentiment / em-dash wording in a built Harbor Now
 * folder or a dated Harbor markdown folder. Surface Noise is computed once
 * per edition date from --data (always the shared main harbor files).
 *
 *   node scripts/harbor-rewrite-public.mjs <dir> [--data <repo-root>]
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadVolatilityByDate,
  rewriteCrowdMood,
  rewriteHarborPage,
  scrubPublicCopy,
  surfaceNoiseForDate,
  surfaceNoiseLine,
} from '../src/harbor-surface-noise.mjs';

// Blog titles renamed on keelwisetrading.com; the Harbor Now blog strip still builds from older data.
export const BLOG_TITLE_RENAMES = [
  [
    "The Wisdom of Crowds, Part 1: The Ox at the County Fair",
    "Tide vs. Noise, Part 1: The Tide Underneath and the Chop on Top"
  ],
  [
    "The Wisdom of Crowds, Part 2: Thinking for Yourself, in Good Company",
    "Tide vs. Noise, Part 2: Steady Water and a Wide Harbor"
  ],
  [
    "The Wisdom of Crowds, Part 3: Buyers or Sellers in Charge",
    "Tide vs. Noise, Part 3: Buyers or Sellers in Charge"
  ],
  [
    "Safe Harbor in Rough Water: Why Bonds Matter When Institutional Tides Pull Back",
    "Safe Harbor in Rough Water: Why Bonds Matter When the Tide Pulls Back"
  ],
  [
    "Where is the smart money moving? Reading the footprints before the crowd catches on",
    "Where is the tide moving? Reading the current underneath the chop on top"
  ]
];

export function renameBlogTitles(html) {
  let out = html;
  for (const [from, to] of BLOG_TITLE_RENAMES) out = out.split(`<span>${from}</span>`).join(`<span>${to}</span>`);
  return out;
}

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
    if (file.endsWith('README.md')) continue;
    const raw = await readFile(file, 'utf8');
    const date = dateFromPath(file);
    let next = raw;
    if (file.endsWith('.html')) {
      next = renameBlogTitles(rewriteHarborPage(raw, { date, volatilityByDate }));
    } else if (/\d{4}-\d{2}-\d{2}-(overnight|midday|rollup|morning|afternoon)\.md$/.test(file)) {
      const state = date ? surfaceNoiseForDate(date, volatilityByDate) : 'quiet';
      next = rewriteCrowdMood(raw, state);
      if (
        /-(overnight|midday|rollup)\.md$/.test(file) &&
        !/^\*\*Surface Noise:\*\*/m.test(next)
      ) {
        next = `${next.trim()}\n\n${surfaceNoiseLine(state)}\n`;
      }
    } else {
      next = scrubPublicCopy(raw);
    }
    if (next !== raw) {
      await writeFile(file, next.endsWith('\n') || file.endsWith('.html') ? next : `${next}\n`);
      changed += 1;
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
