/** Every hover panel on Harbor Now and /blog/ fully collapses when closed, and
 *  shows all of its body content when open — including bodies with several
 *  direct children, which used to leave later rows visible. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.HOVER_PANEL_TEST_PORT || 4294);
const ORIGIN = `http://127.0.0.1:${PORT}`;

function pagesWithHoverPanels() {
  const pages = [];
  const add = (urlPath, file) => {
    const html = readFileSync(file, 'utf8');
    if (html.includes('class="') && /class="[^"]*\bhover-panel\b/.test(html)) pages.push(urlPath);
  };
  add('/harbor-now/', path.join(root, 'harbor-now', 'index.html'));
  add('/blog/', path.join(root, 'blog', 'index.html'));
  for (const name of readdirSync(path.join(root, 'harbor-now')).filter((f) => /^\d{4}-/.test(f)).sort()) {
    const file = path.join(root, 'harbor-now', name, 'index.html');
    if (existsSync(file)) add(`/harbor-now/${name}/`, file);
  }
  return pages;
}

const startServer = () =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'scripts/serve.mjs'), String(PORT)], {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const timer = setTimeout(() => reject(new Error('server did not start')), 10000);
    child.stdout.on('data', (c) => {
      if (String(c).includes('serving')) {
        clearTimeout(timer);
        resolve(child);
      }
    });
    child.on('error', reject);
  });

test('hover panels on Harbor Now and /blog/ collapse fully and show all content when open', async () => {
  const paths = pagesWithHoverPanels();
  assert.ok(paths.includes('/harbor-now/'), 'Harbor Now index is checked');
  assert.ok(paths.includes('/blog/'), 'the blog index is checked');
  assert.ok(paths.length >= 2, 'at least the two named pages are present');

  const server = await startServer();
  const browser = await chromium.launch();
  const failures = [];
  let panelCount = 0;
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      hasTouch: false,
    });
    await context.addInitScript(() => {
      const orig = window.matchMedia.bind(window);
      window.matchMedia = (q) => {
        if (q.includes('hover: hover') && q.includes('pointer: fine')) {
          return {
            matches: true,
            media: q,
            addEventListener() {},
            removeEventListener() {},
            addListener() {},
            removeListener() {},
            onchange: null,
            dispatchEvent() {
              return false;
            },
          };
        }
        return orig(q);
      };
    });
    const page = await context.newPage();
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const p of paths) {
      await page.goto(ORIGIN + p, { waitUntil: 'load' });
      await page.waitForFunction(() => document.documentElement.classList.contains('hover-panel-js'));
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());

      const n = await page.locator('.hover-panel').count();
      if (n === 0) {
        failures.push(`${p}: expected at least one hover-panel`);
        continue;
      }
      panelCount += n;

      const report = await page.evaluate(() => {
        const out = [];
        const panels = [...document.querySelectorAll('.hover-panel')];
        for (const panel of panels) {
          // The "Add a comment" box stays hidden until comments.js confirms the API,
          // so it has no layout to measure here.
          if (panel.hasAttribute('hidden') || panel.closest('[hidden]')) continue;
          const body = panel.querySelector(':scope > .hover-panel__body');
          const heading = panel.querySelector(':scope > .hover-panel__heading');
          const id =
            panel.id ||
            (panel.hasAttribute('data-harbor-wrapup')
              ? 'wrap-up'
              : panel.hasAttribute('data-harbor-brief')
                ? 'news-to-sectors'
                : panel.hasAttribute('data-harbor-in-harbor')
                  ? 'today-in-the-harbor'
                  : panel.hasAttribute('data-harbor-feature')
                    ? 'where-money-goes'
                    : panel.getAttribute('data-blog-post') ||
                      panel.closest('[data-blog-post]')?.getAttribute('data-blog-post') ||
                      panel.className);
          if (!body) {
            out.push({ id, error: 'missing body' });
            continue;
          }
          const label = id;
          const children = [...body.children];
          const closedH = body.getBoundingClientRect().height;
          const closedKids = children.map((el) => el.getBoundingClientRect().height);
          panel.classList.add('is-open');
          const openH = body.getBoundingClientRect().height;
          const openKids = children.map((el, i) => {
            const r = el.getBoundingClientRect();
            return { i, h: r.height, top: r.top, bottom: r.bottom, tag: el.tagName.toLowerCase() };
          });
          const bodyBox = body.getBoundingClientRect();
          const clipped = openKids.filter((k) => k.h > 0.5 && k.bottom - bodyBox.bottom > 2);
          const hidden = openKids.filter((k) => k.h <= 0.5);
          panel.classList.remove('is-open');
          out.push({
            id: label,
            childCount: children.length,
            closedH,
            closedKids,
            openH,
            hidden,
            clipped,
            headingH: heading ? heading.getBoundingClientRect().height : 0,
          });
        }
        return out;
      });

      for (const row of report) {
        if (row.error) {
          failures.push(`${p} ${row.id}: ${row.error}`);
          continue;
        }
        if (row.headingH < 8) failures.push(`${p} ${row.id}: heading should stay visible when closed (h=${row.headingH})`);
        if (row.closedH > 2) failures.push(`${p} ${row.id}: closed height should be ~0, got ${row.closedH.toFixed(2)} (${row.childCount} children)`);
        if (row.openH < 20) failures.push(`${p} ${row.id}: open height should show content, got ${row.openH.toFixed(2)}`);
        if (row.hidden.length) {
          failures.push(
            `${p} ${row.id}: ${row.hidden.length} child(ren) still have no height when open: ${row.hidden.map((k) => k.tag + '#' + k.i).join(', ')}`,
          );
        }
        if (row.clipped.length) {
          failures.push(
            `${p} ${row.id}: ${row.clipped.length} child(ren) clipped when open: ${row.clipped.map((k) => k.tag + '#' + k.i).join(', ')}`,
          );
        }
      }
    }
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }

  assert.equal(failures.length, 0, failures.join('\n'));
  assert.ok(panelCount >= 2, `expected several panels, counted ${panelCount}`);
});
