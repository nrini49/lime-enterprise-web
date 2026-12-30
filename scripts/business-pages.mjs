#!/usr/bin/env node
import { normalizePageTitle } from '../src/seo.mjs';
/**
 * Build the GitHub Pages copy of the site for business.limesignalworks.com (2026-12-01).
 *
 * Noal's decision: one blog only, at https://www.limesignalworks.com/blog/. GitHub Pages
 * cannot send a server 301, so in the business copy every blog page is replaced by a small
 * redirect page (meta refresh + canonical + location.replace) to the matching www page.
 * Everything that is not the blog is copied unchanged.
 *
 * A post is only redirected once its www page is really live (HTTP 200 with
 * data-blog-single="<slug>"), and /blog/ only once the www list links every post, so a
 * business reader is never sent to a missing page. Until then the business page stays as it was.
 *
 *   node scripts/business-pages.mjs <outDir> [--no-check]
 *
 * Used by .github/workflows/blog-www.yml. Prints one line per blog page: REDIRECT or KEEP.
 */
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { SITE_ORIGIN } from '../src/seo.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] || path.join(root, '_business'));
const check = !process.argv.includes('--no-check');
const SKIP = new Set(['.git', '.github', 'node_modules', 'dist', '_business', 'tests']);

const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function redirectPage(url, title) {
  const u = esc(url);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(normalizePageTitle(title))} | LIME Signalworks</title>
<link rel="canonical" href="${u}">
<meta name="robots" content="noindex, follow">
<meta http-equiv="refresh" content="0; url=${u}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>location.replace(${JSON.stringify(url)} + location.hash);</script>
</head>
<body style="background:#0b0f0c;color:#e8efe9;font-family:system-ui,sans-serif;padding:2rem">
<p>The LIME Signalworks blog lives at <a style="color:#a3e635" href="${u}">${u}</a>.</p>
</body>
</html>
`;
}

async function live(url, test) {
  if (!check) return true;
  try {
    const res = await fetch(`${url}?v=${Date.now()}`, { redirect: 'follow', headers: { 'cache-control': 'no-cache' } });
    if (res.status !== 200) return false;
    return test(await res.text());
  } catch {
    return false;
  }
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
// Copy each top-level entry (out may sit inside the repo, which cp of the root would refuse).
for (const name of await readdir(root)) {
  if (SKIP.has(name) || path.join(root, name) === out) continue;
  await cp(path.join(root, name), path.join(out, name), { recursive: true });
}
await writeFile(path.join(out, '.nojekyll'), '');

const { posts } = JSON.parse(await readFile(path.join(root, 'data', 'blog.json'), 'utf8'));
const pagePosts = posts.filter((p) => p.page);

for (const p of pagePosts) {
  const url = `${SITE_ORIGIN}/blog/${p.id}/`;
  const ok = await live(url, (html) => html.includes(`data-blog-single="${p.id}"`));
  if (ok) await writeFile(path.join(out, 'blog', p.id, 'index.html'), redirectPage(url, p.title));
  console.log(`${ok ? 'REDIRECT' : 'KEEP'} /blog/${p.id}/ -> ${url}`);
}

const indexUrl = `${SITE_ORIGIN}/blog/`;
const indexOk = await live(indexUrl, (html) => pagePosts.every((p) => html.includes(`href="/blog/${p.id}/"`)));
if (indexOk) await writeFile(path.join(out, 'blog', 'index.html'), redirectPage(indexUrl, 'Blog'));
console.log(`${indexOk ? 'REDIRECT' : 'KEEP'} /blog/ -> ${indexUrl}`);

const modUrl = `${SITE_ORIGIN}/blog/moderate/`;
const modOk = await live(modUrl, (html) => html.includes('blog'));
if (modOk) await writeFile(path.join(out, 'blog', 'moderate', 'index.html'), redirectPage(modUrl, 'Blog comments'));
console.log(`${modOk ? 'REDIRECT' : 'KEEP'} /blog/moderate/ -> ${modUrl}`);
