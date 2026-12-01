#!/usr/bin/env node
/**
 * Publish the day's approved blog posts (2026-11-29). No sign-in to any host is needed:
 * the post is added to data/blog.json, the site is rebuilt, the blog checks run, and with
 * --push the change is committed and pushed to main. The push runs the "Blog to www" GitHub
 * Action (.github/workflows/blog-www.yml), which uploads blog/ to the www host so the post is
 * live at https://www.limesignalworks.com/blog/<slug>/ within a couple of minutes, and points
 * the old business.limesignalworks.com blog addresses at it.
 *
 *   node scripts/publish-blog.mjs --from /workspace/blog              # check + build only
 *   node scripts/publish-blog.mjs --from /workspace/blog --push       # ... then commit, push, archive
 *   node scripts/publish-blog.mjs --from /workspace/blog --dry-run    # report only, change nothing
 *   node scripts/publish-blog.mjs --file path/to/post.md --force-approved   # one file, no review file (local trials only)
 *
 * Folder layout under --from:
 *   ready/<name>.md       finished posts (front matter: title, date, summary, slug; optional author)
 *   reviews/<name>.md     the review; its first line is APPROVED or CHANGES NEEDED
 *   published/            where a post and its review move once they are live (with --push)
 *
 * A post publishes only when: it is not marked status: hold in the front matter, its review's first line is APPROVED, its date is today or
 * earlier (New York time), its slug is new, and it passes the copy rules in
 * src/blog-post.mjs. Anything else is skipped with a reason and left where it is.
 * Exit code: 0 = ran (even if nothing was due), 1 = a build, test or push failed.
 */
import { readFile, writeFile, readdir, mkdir, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseFrontMatter, postFromMarkdown, insertPost, reviewVerdict } from '../src/blog-post.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name) => {
  const hit = args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (!hit) return undefined;
  if (hit.includes('=')) return hit.slice(hit.indexOf('=') + 1);
  const next = args[args.indexOf(hit) + 1];
  return next && !next.startsWith('--') ? next : true;
};
const from = path.resolve(String(opt('from') || '/workspace/blog'));
const single = opt('file');
const push = Boolean(opt('push'));
const dryRun = Boolean(opt('dry-run'));
const forceApproved = Boolean(opt('force-approved'));
const today = String(opt('today') || new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }));
const LIVE_BASE = 'https://www.limesignalworks.com';

// A fixed identity for the publisher's commits (and for a rebase after a rejected push).
const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: 'LIME Blog Publisher',
  GIT_AUTHOR_EMAIL: 'nrini49@users.noreply.github.com',
  GIT_COMMITTER_NAME: 'LIME Blog Publisher',
  GIT_COMMITTER_EMAIL: 'nrini49@users.noreply.github.com',
};
function run(cmd, cmdArgs, { quiet = false } = {}) {
  const res = spawnSync(cmd, cmdArgs, { cwd: root, encoding: 'utf8', env: GIT_ENV });
  if (!quiet || res.status !== 0) process.stdout.write((res.stdout || '') + (res.stderr || ''));
  return res;
}
function must(cmd, cmdArgs, what) {
  const res = run(cmd, cmdArgs, { quiet: true });
  if (res.status !== 0) {
    console.error(`FAILED: ${what}`);
    process.exit(1);
  }
  return res.stdout;
}

const dataFile = path.join(root, 'data', 'blog.json');
const originalData = await readFile(dataFile, 'utf8');
const blog = JSON.parse(originalData);

// Which files to look at.
let candidates = [];
if (single) {
  candidates = [path.resolve(String(single))];
} else {
  const readyDir = path.join(from, 'ready');
  if (!existsSync(readyDir)) {
    console.error(`no ready folder at ${readyDir}`);
    process.exit(1);
  }
  candidates = (await readdir(readyDir)).filter((n) => n.endsWith('.md')).sort().map((n) => path.join(readyDir, n));
}

const toPublish = [];
const skipped = [];
let posts = blog.posts;
for (const file of candidates) {
  const name = path.basename(file);
  const reviewFile = path.join(from, 'reviews', name);
  const raw = existsSync(file) ? await readFile(file, 'utf8') : '';
  let status = '';
  try {
    status = String(parseFrontMatter(raw).meta.status || '').toLowerCase();
  } catch {
    /* a later parse reports the real front-matter error */
  }
  if (status === 'hold') {
    skipped.push(`${name}: on hold (status: hold)`);
    continue;
  }
  if (!forceApproved) {
    if (!existsSync(reviewFile)) {
      skipped.push(`${name}: waiting for review (no reviews/${name})`);
      continue;
    }
    const verdict = reviewVerdict(await readFile(reviewFile, 'utf8'));
    if (verdict !== 'APPROVED') {
      skipped.push(`${name}: review says ${verdict === 'UNKNOWN' ? 'neither APPROVED nor CHANGES NEEDED on its first line' : verdict}`);
      continue;
    }
  }
  let post;
  try {
    post = postFromMarkdown(raw || await readFile(file, 'utf8'), { fileName: name });
  } catch (err) {
    skipped.push(`REFUSED ${err.message}`);
    continue;
  }
  if (post.date > today) {
    skipped.push(`${name}: dated ${post.date}, waits until that morning`);
    continue;
  }
  try {
    posts = insertPost(posts, post);
  } catch (err) {
    skipped.push(`${name}: ${err.message}`);
    continue;
  }
  toPublish.push({ file, reviewFile, name, post });
}

for (const s of skipped) console.log(`skip: ${s}`);
if (!toPublish.length) {
  console.log(`nothing to publish today (${today})`);
  process.exit(0);
}
for (const t of toPublish) console.log(`publish: ${t.name} -> ${LIVE_BASE}${t.post.url} (${t.post.date}, "${t.post.title}")`);
if (dryRun) {
  console.log('dry run: nothing changed');
  process.exit(0);
}

// Make sure we are on an up-to-date main before writing (other jobs push to main too).
if (push) {
  const branch = must('git', ['rev-parse', '--abbrev-ref', 'HEAD'], 'read the branch').trim();
  if (branch !== 'main') {
    console.error(`--push publishes from main only; this checkout is on ${branch}`);
    process.exit(1);
  }
  if (must('git', ['status', '--porcelain', '--untracked-files=no'], 'git status').trim()) {
    console.error('the checkout has uncommitted changes; refusing to publish on top of them');
    process.exit(1);
  }
  must('git', ['pull', '--rebase', '--quiet', 'origin', 'main'], 'pull the latest main');
  // Re-read after the pull, so a post merged meanwhile is not lost.
  const fresh = JSON.parse(await readFile(dataFile, 'utf8'));
  posts = fresh.posts;
  for (const t of toPublish) posts = insertPost(posts, t.post);
}

await writeFile(dataFile, JSON.stringify({ ...blog, posts }, null, 2) + '\n', 'utf8');
must('npm', ['run', 'build', '--silent'], 'build the site');
const tests = ['tests/blog-daily.test.mjs', 'tests/blog-comments.test.mjs', 'tests/site-pages.test.mjs', 'tests/links-new-window.test.mjs', 'tests/content-invariants.test.mjs'];
const t = spawnSync('node', ['--test', ...tests], { cwd: root, encoding: 'utf8' });
if (t.status !== 0) {
  const out = `${t.stdout || ''}${t.stderr || ''}`;
  const at = out.indexOf('failing tests:');
  process.stdout.write((at >= 0 ? out.slice(at) : out.slice(-4000)) + '\n');
  console.error('FAILED: blog checks. Undoing the change.');
  await writeFile(dataFile, originalData, 'utf8');
  for (const x of toPublish) run('rm', ['-rf', path.join(root, 'blog', x.post.id)], { quiet: true });
  run('npm', ['run', 'build', '--silent'], { quiet: true });
  process.exit(1);
}
console.log('build and blog checks passed');

if (!push) {
  console.log('not pushed (add --push to commit, push to main and archive the files)');
  process.exit(0);
}

const titles = toPublish.map((x) => x.post.title).join('; ');
// Only this run's changes are in the tree (the checkout was clean before), so stage them all.
must('git', ['add', '-A'], 'stage');
if (!must('git', ['diff', '--cached', '--name-only'], 'diff').trim()) {
  console.log('nothing changed after the build');
  process.exit(0);
}
must('git', ['commit', '-q', '-m', `Blog: publish ${titles}`], 'commit');
let pushed = run('git', ['push', '--quiet', 'origin', 'HEAD:main'], { quiet: true });
if (pushed.status !== 0) {
  must('git', ['pull', '--rebase', '--quiet', 'origin', 'main'], 'rebase after a rejected push');
  pushed = run('git', ['push', '--quiet', 'origin', 'HEAD:main'], { quiet: true });
}
if (pushed.status !== 0) {
  console.error('FAILED: push to main');
  process.exit(1);
}
const sha = must('git', ['rev-parse', 'HEAD'], 'rev-parse').trim();
console.log(`pushed ${sha.slice(0, 7)} to main`);

if (!single) {
  const pubDir = path.join(from, 'published');
  await mkdir(pubDir, { recursive: true });
  for (const x of toPublish) {
    await rename(x.file, path.join(pubDir, x.name));
    if (existsSync(x.reviewFile)) await rename(x.reviewFile, path.join(pubDir, x.name.replace(/\.md$/, '.review.md')));
  }
}
for (const x of toPublish) console.log(`LIVE_URL ${LIVE_BASE}${x.post.url}`);
