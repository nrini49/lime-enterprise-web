/**
 * The site pages: Home, How Rosie Works, Indicators, Harbor Now, Blog and Crew.
 * Every page carries the same masthead menu, one h1, and only links
 * and assets that resolve to real files, so the output can be uploaded to any static
 * host as plain files.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as cheerio from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(path.join(root, 'data/homepage.json'), 'utf8'));
const blog = JSON.parse(readFileSync(path.join(root, 'data/blog.json'), 'utf8'));
const { pages, sectionOrder } = data;
const load = (file) => cheerio.load(readFileSync(path.join(root, file), 'utf8'));
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

test('site: each menu page is built to its folder', () => {
  assert.deepEqual(pages.map((p) => p.file), ['index.html', 'how-keelwise-trading-works/index.html', 'indicators/index.html', 'products/index.html', 'tools-we-trust/index.html', 'harbor-now/index.html', 'blog/index.html', 'crew/index.html']);
  for (const p of pages) assert.ok(existsSync(path.join(root, p.file)), `${p.file} exists`);
});

test('site: every page has the same menu, with itself marked current', () => {
  for (const p of pages) {
    const $ = load(p.file);
    const links = $('.masthead__nav a')
      .map((_, el) => ({ text: norm($(el).text()), href: $(el).attr('href'), current: $(el).attr('aria-current') || null, target: $(el).attr('target') || null }))
      .get();
    assert.deepEqual(links.map((l) => l.text), pages.map((x) => x.nav), `${p.file}: menu labels`);
    links.forEach((l, i) => {
      if (pages[i].id === p.id) {
        assert.deepEqual([l.href, l.current], ['#main', 'page'], `${p.file}: own entry`);
      } else {
        assert.deepEqual([l.href, l.current, l.target], [pages[i].path, null, null], `${p.file}: link to ${pages[i].id}`);
      }
    });
    assert.equal($('.masthead__nav').attr('aria-label'), 'Site pages');
  }
});

test('site: one h1 per page, and each page holds exactly its sections', () => {
  for (const p of pages) {
    const $ = load(p.file);
    assert.equal($('h1').length, 1, `${p.file}: one h1`);
    const expected = sectionOrder.filter((s) => s.page === p.id).map((s) => s.id);
    const rendered = $('main section[id]').map((_, el) => $(el).attr('id')).get();
    if (p.id === 'indicators') {
      assert.deepEqual(rendered, ['indicators', 'bundle', 'plans', 'access', 'rosie-upsell', 'close', 'faq'], `${p.file}: sales sections`);
      continue;
    }
    if (p.id === 'products') {
      assert.deepEqual(rendered, ['harbor', 'rosie', 'installation', 'close'], `${p.file}: product sections`);
      continue;
    }
    if (p.id === 'harbor') {
      // Harbor Now always carries today-in-the-harbor, where-money-goes and
      // market-report (the last of those is in sectionOrder). A News-to-Sectors
      // brief may still lead the index when it is newer than the latest close.
      const harborExpected = [
        ...(rendered[0] === 'news-to-sectors' ? ['news-to-sectors'] : []),
        'today-in-the-harbor',
        ...(rendered.includes('market-watchlist-brief') ? ['market-watchlist-brief'] : []),
        'where-money-goes',
        ...expected,
      ];
      assert.deepEqual(rendered, harborExpected, `${p.file}: sections`);
      continue;
    }
    assert.deepEqual(rendered, expected, `${p.file}: sections`);
  }
});

test('site: How Rosie Works jump list has five hooks, numbered in order, and no Indicators item', () => {
  const $how = load('how-keelwise-trading-works/index.html');
  const hooks = $how('[data-hooks] .hook').map((_, el) => ({
    n: norm($how(el).find('.hook__n').text()),
    title: norm($how(el).find('.hook__title').text()),
    href: $how(el).attr('href'),
  })).get();
  assert.deepEqual(
    hooks,
    [
      { n: '01 · Three steps', title: 'You set the rules. The Keelwise Trading server proposes. You supervise.', href: '#how-it-works' },
      { n: '02 · Protection', title: 'A protective stop on every buy', href: '#protection' },
      { n: '03 · Risk limits', title: 'Risk per trade follows the season', href: '#limits' },
      { n: '04 · Always yours', title: 'STOP ALL and FLATTEN ALL', href: '#protection' },
      { n: '05 · Try Keelwise Trading first', title: 'Your first month is $1', href: '/#evaluation' },
    ],
  );
  assert.equal($how('[data-hooks] a[href*="indicators"]').length, 0);
});

test("site: Rosie's Rules body is wrapped in a hover-panel, with the heading and teaser still visible", () => {
  const $how = load('how-keelwise-trading-works/index.html');
  const section = $how('#rules');
  const panel = section.find('.hover-panel');
  assert.equal(panel.length, 1, '#rules contains one hover-panel');
  assert.equal(panel.find('> .hover-panel__heading').length, 1);
  assert.equal(panel.find('> .hover-panel__body').length, 1);
  assert.equal(norm(section.find('#rules-title').text()), 'All of the rules of the Keelwise Trading server, in plain words');
  assert.match(
    norm(panel.find('> .hover-panel__heading').text()),
    /The guardrails on every order, with Schwab, tastytrade and OANDA/,
  );
  assert.equal(panel.find('.hover-panel__heading #rules-title').length, 1);
  assert.equal(panel.find('.hover-panel__body #rules-title').length, 0, 'heading stays outside the collapsed body');
  assert.equal(panel.find('.hover-panel__body [data-rules="full"]').length, 1);
  assert.equal(panel.find('.hover-panel__body #rules-who-sets').length, 1);
  // The rule text stays in the document for SEO and no-JS readers.
  assert.match(norm(panel.find('.hover-panel__body').text()), /A stop on every buy/);
  const html = readFileSync(path.join(root, 'how-keelwise-trading-works/index.html'), 'utf8');
  assert.match(html, /href="\/assets\/css\/hover-panel\.css"/);
  assert.match(html, /src="\/assets\/js\/hover-panel\.js"/);
});

test('site: Home is the short page; How Rosie Works ends with Partners', () => {
  const words = (file) => norm(load(file)('main').text()).split(' ').length;
  const home = words('index.html');
  const how = words('how-keelwise-trading-works/index.html');
  assert.ok(home < how, `Home (${home} words) is shorter than How Rosie Works (${how})`);
  assert.equal(load('how-keelwise-trading-works/index.html')('main section[id]').last().attr('id'), 'partners');
  const $ind = load('indicators/index.html');
  assert.equal($ind('main section[id]').first().attr('id'), 'indicators');
});

test('site: links to another page and its sections resolve', () => {
  for (const p of pages) {
    const $ = load(p.file);
    $('a[href^="/"]').each((_, el) => {
      const href = $(el).attr('href');
      const [pathAndQuery, hash] = href.split('#');
      const pathPart = pathAndQuery.split('?')[0];
      const file = path.join(root, pathPart.endsWith('/') ? `${pathPart}index.html` : pathPart);
      assert.ok(existsSync(file) && statSync(file).isFile(), `${p.file}: ${href} has a file behind it`);
      if (hash && file.endsWith('.html')) {
        const other = cheerio.load(readFileSync(file, 'utf8'));
        assert.equal(other(`#${hash}`).length, 1, `${p.file}: ${href} target exists`);
      }
    });
  }
});

test('site: assets are root-relative files that exist, with no host-specific paths', () => {
  for (const p of pages) {
    const html = readFileSync(path.join(root, p.file), 'utf8');
    const $ = cheerio.load(html);
    $('[src], link[href], video[poster]').each((_, el) => {
      for (const attr of ['src', 'href', 'poster']) {
        const v = $(el).attr(attr);
        if (!v || v.startsWith('data:') || el.tagName === 'a') continue;
        // The contact form's "are you human" check loads from Cloudflare Turnstile (approved Dec 30, 2026).
        if (attr === 'src' && v === 'https://challenges.cloudflare.com/turnstile/v0/api.js') continue;
        if (el.tagName === 'link' && $(el).attr('rel') === 'canonical') {
          assert.match(v, /^https:\/\/www\.limesignalworks\.com\//, `${p.file}: canonical is a www URL`);
          continue;
        }
        assert.ok(v.startsWith('/'), `${p.file}: ${attr}="${v}" is root-relative`);
        const file = v.split('#')[0].split('?')[0];
        assert.ok(existsSync(path.join(root, file)), `${p.file}: ${v} exists`);
      }
    });
    assert.ok(!/\/_vercel|\/api\//.test(html), `${p.file}: no host-specific endpoints`);
  }
});

test('blog: an honest empty state until a real post exists, and no comment box in the served markup', () => {
  const $ = load('blog/index.html');
  assert.equal(norm($('h1').text()), 'Blog');
  if (blog.posts.length === 0) {
    assert.equal($('[data-blog-empty]').length, 1, 'the coming-soon note shows');
    assert.match(norm($('[data-blog-empty]').text()), /No posts yet\./);
    assert.equal($('[data-blog-posts] > li').length, 0, 'no invented posts');
  } else {
    assert.equal($('[data-blog-posts] > li').length, blog.posts.length);
  }
  assert.equal($('form, input, textarea, select').filter((_, el) => $(el).closest('[data-contact]').length === 0).length, 0, 'the comment box is built by comments.js only where the endpoint answers');
  assert.equal($('[data-contact-form]').length, 1);
});

test('harbor: the "Latest from the blog" strip closes the Harbor Now page', () => {
  const $ = load('harbor-now/index.html');
  const strip = $('[data-blog-strip]');
  assert.equal(strip.length, 1);
  assert.ok(strip.is($('main > section').last()), 'the strip is the last section on the page');
  assert.equal(norm(strip.find('h2').text()), 'Latest from the blog');
  assert.equal(strip.find('a[href="/blog/"]').length, 1);
  if (blog.posts.length === 0) assert.equal(strip.find('[data-blog-strip-empty]').length, 1);
  // The report itself is unchanged: latest edition and the full archive.
  assert.ok($('[data-harbor-archive] li').length >= 47);
});

test('site: no page names anyone outside the approved credits', () => {
  for (const p of pages) {
    const text = norm(load(p.file)('body').text()).toLowerCase();
    for (const name of ['sean', 'rechtman']) assert.ok(!text.includes(name), `${p.file} names "${name}"`);
  }
});

// 2026-11-22 (owner t1991u): the first, pinned post anchors the blog. Shown in full, by Noal,
// ending with a "Share your experience" link to the contact section. Comments (2026-11-24) are
// built by assets/js/comments.js, so the served markup still has no box (tests/blog-comments.test.mjs).
test('blog: the pinned first post is a hover card, by Noal, with the title linking to the post', () => {
  const $ = load('blog/index.html');
  const first = $('[data-blog-posts] > li').first();
  assert.equal(first.attr('data-blog-post'), 'who-judges-the-rules');
  assert.equal(first.find('[data-pinned]').length, 1, 'marked as pinned');
  assert.equal(norm(first.find('h3').text()), "Who judges whether Keelwise Trading's rules work?");
  assert.equal(first.find('h3 a').attr('href'), '/blog/who-judges-the-rules/');
  assert.equal(first.find('time').attr('datetime'), '2026-11-22');
  assert.equal(norm(first.find('time').text()), 'November 22, 2026');
  assert.equal(norm(first.find('[data-attribution]').text()), 'Noal');
  assert.equal(first.attr('data-voice'), 'noal');
  const panel = first.find('> .hover-panel.blog-card-panel');
  assert.equal(panel.length, 1, 'pinned post is a hover card');
  assert.ok(panel.hasClass('hover-panel--wait-js'));
  assert.equal(panel.find('> .hover-panel__heading').length, 1);
  assert.equal(panel.find('> .hover-panel__body').length, 1);
  assert.equal(
    norm(panel.find('> .hover-panel__body [data-blog-summary]').text()),
    "Whether Keelwise Trading follows its rules can be checked today. Whether the rules are worth having shows up in your own records. Your experience is the test.",
  );
  assert.equal(first.find('[inert]').length, 0, 'inert is not in the static markup (no-JS must stay usable)');
  assert.equal($('[data-comments="who-judges-the-rules"]').length, 1, 'comments stay on the blog index');
  assert.ok(!/Read the post|Open this post on its own page/i.test(panel.text()), 'no Read the post prompt');
  assert.equal(panel.find('[class*="caret"], [class*="chevron"], [class*="arrow"]').length, 0, 'no caret classes');
  assert.equal($('#contact').length, 1, 'the contact section is on the page');
  assert.equal($('form, input, textarea, select, button').filter((_, el) => $(el).closest('[data-contact]').length === 0).length, 0, 'no comment box in the served markup');
});
