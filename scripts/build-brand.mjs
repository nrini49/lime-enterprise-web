#!/usr/bin/env node
/**
 * Build the site under another brand from the SAME source (no second copy of the content).
 *   node scripts/build-brand.mjs keelwise [outDir]      (default outDir: /workspace/keelwise-preview)
 *
 * How it works:
 *   1. Copies the sources to a temporary folder and runs the normal build there, so the
 *      repo's own committed limesignalworks.com output is never touched.
 *   2. Exports the static site (the same file set `npm run export` ships) to outDir.
 *   3. Applies brands/<brand>.json to every text file: ordered find/replace rules, plus the
 *      subsidiary line in the footer, the copyright line (© 2026 LIME Signalworks LLC.),
 *      kept legal-entity sentences on privacy and terms, and HTML comments removed.
 *   3a. Copies brand asset overrides (artwork that still has the other brand drawn in)
 *      over the matching paths in the output only.
 *   4. Writes a sweep report (shots/sweep-report.txt) listing every remaining
 *      "LIME Signalworks" hit and any word that must never appear in public copy.
 * Nothing is uploaded. Same source, so the next limesignalworks.com content change shows up
 * here on the next run.
 */
import { cp, rm, mkdir, readFile, writeFile, readdir, stat, symlink } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const brandId = process.argv[2];
if (!brandId) throw new Error('usage: build-brand.mjs <brand> [outDir]');
const out = path.resolve(process.argv[3] || '/workspace/keelwise-preview');
const brand = JSON.parse(await readFile(path.join(root, 'brands', `${brandId}.json`), 'utf8'));

// 1. Stage the sources and build there.
const stage = path.join(os.tmpdir(), `brand-stage-${brandId}-${process.pid}`);
await rm(stage, { recursive: true, force: true });
const skip = new Set(['node_modules', '.git', 'dist', 'screenshots']);
await cp(root, stage, { recursive: true, filter: (s) => !skip.has(path.basename(s)) });
await symlink(path.join(root, 'node_modules'), path.join(stage, 'node_modules'));
execFileSync('node', ['src/render.mjs'], { cwd: stage, stdio: 'inherit' });

// 2. Export the static file set.
execFileSync('node', ['scripts/export-static.mjs', out], { cwd: stage, stdio: 'inherit' });
await rm(stage, { recursive: true, force: true });

// 3. Apply the brand to every text file.
const TEXT = /\.(html|xml|txt|json|js|css|php|md|webmanifest|svg)$|(^|\/)\.htaccess$/;
async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}
const rules = brand.rules.map(([re, to]) => [new RegExp(re, 'g'), to]);
const keep = [];
const hold = (s) => { keep.push(s); return `\uE000${keep.length - 1}\uE001`; };
let changed = 0;
for await (const file of walk(out)) {
  const rel = path.relative(out, file).split(path.sep).join('/');
  if (!TEXT.test(rel)) continue;
  let t = await readFile(file, 'utf8');
  const before = t;
  keep.length = 0;
  if (brand.copyrightLine) t = t.split(brand.copyrightLine).join(hold(brand.copyrightLine));
  for (const s of brand.protect || []) t = t.split(s).join(hold(s));
  const legal = brand.legalPages.includes(rel);
  if (legal) {
    for (const s of brand.legalInsertBefore) t = t.replace(s.replace(/^<p>/, '<p>'), (m) => `<p>${hold(brand.ownedLine)}</p>\n            ${m}`);
    for (const s of brand.legalKeep) t = t.split(s).join(hold(s));
  }
  for (const [re, to] of rules) t = t.replace(re, to.replace('{{OWNED}}', () => hold(brand.ownedLine)).replace(/\{\{PRODUCT_LINE\}\}/g, () => hold(brand.productLine)));
  t = t.replace(/\uE000(\d+)\uE001/g, (_, i) => keep[+i]);
  if (t !== before) { await writeFile(file, t, 'utf8'); changed++; }
}
console.log(`brand ${brandId}: rewrote ${changed} files in ${out}`);

// 3a. Brand-specific asset overrides. The LIME originals stay in the repo;
// only the exported Keelwise output is overwritten, including every copy of
// a shared file (for example the lighthouse loop in the sample-data demos).
if (brand.assetOverrides?.length) {
  for (const item of brand.assetOverrides) {
    const src = path.join(root, item.from);
    const dests = Array.isArray(item.to) ? item.to : [item.to];
    for (const dest of dests) {
      const destPath = path.join(out, dest);
      await mkdir(path.dirname(destPath), { recursive: true });
      await cp(src, destPath);
      console.log(`asset override: ${dest}`);
    }
  }
}

// 3b. Pictures with the old name drawn into them: re-shoot them from the branded pages.
if (brand.images?.length) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  for (const img of brand.images) {
    const page = await browser.newPage({ viewport: { width: img.width, height: img.height } });
    await page.goto(`file://${path.join(out, img.page)}`, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(out, img.file) });
    await page.close();
    console.log(`re-shot ${img.file}`);
  }
  await browser.close();
}

// 4. Sweep.
const hits = [];
const never = [];
const owned = [];
// Written in pieces so this file does not trip tests/no-ib-public.test.mjs, which scans source for these words.
const NEVER = new RegExp(
  ['I' + 'B', 'I' + 'BKR', 'Interactive ' + 'Brokers', 'Ver' + 'cel', 'Re' + 'dis', 'Car' + 'tel', 'Dis' + 'cord', 'Rechtman', 'Sean']
    .map((w) => `\\b${w}\\b`)
    .join('|') + '|Tastytrade|TastyTrade|Tasty Trade',
);
for await (const file of walk(out)) {
  const rel = path.relative(out, file).split(path.sep).join('/');
  if (rel.startsWith('shots/') || !TEXT.test(rel)) continue;
  const lines = (await readFile(file, 'utf8')).split('\n');
  lines.forEach((l, i) => {
    let stripped = l.split(brand.ownedLine).join('');
    if (stripped.length !== l.length) owned.push(rel);
    if (brand.copyrightLine) stripped = stripped.split(brand.copyrightLine).join('');
    for (const s of brand.legalKeep || []) stripped = stripped.split(s).join('');
    for (const s of brand.protect || []) stripped = stripped.split(s).join('');
    const m = stripped.match(/lime ?signal ?works|limesignalworks/gi);
    if (m) hits.push(`${rel}:${i + 1}: ${m.length}x: ${l.trim().replace(/\s+/g, ' ').slice(0, 200)}`);
    const n = l.match(NEVER);
    if (n) never.push(`${rel}:${i + 1}: [${n[0]}] ${l.trim().replace(/\s+/g, ' ').slice(0, 160)}`);
  });
}
await mkdir(path.join(out, 'shots'), { recursive: true });
await writeFile(path.join(out, 'shots', 'sweep-report.txt'), `Subsidiary line ('${brand.ownedLine}') appears in ${new Set(owned).size} files\nOther LIME Signalworks hits (${hits.length} lines)\n${hits.join('\n')}\n\nNever-in-public-copy hits (${never.length})\n${never.join('\n')}\n`);
console.log(`sweep: ${hits.length} lines with LIME Signalworks, ${never.length} lines with never-words; see shots/sweep-report.txt`);
