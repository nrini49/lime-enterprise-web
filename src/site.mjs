/**
 * The site pages (Home, How Rosie Works, Indicators, Harbor Now and Blog) share one
 * masthead menu. The pages and their order live in data/homepage.json (pages); this
 * module turns them into the same <nav> links on every page, including Harbor Now.
 *
 * Links are root-relative ("/how-keelwise-trading-works/"), folder + index.html, so the output runs
 * as plain static files on GoDaddy, which serves index.html for a folder.
 * Links between the site's own pages open in the same window
 * (owner default, 2026-11-22); links to other sites still open a new window. The current
 * page's own entry is a same-page link to #main, marked aria-current="page".
 */
export const NEW_WINDOW = ' target="_blank" rel="noopener noreferrer"';

/** Public Facebook Page. Instagram is not ready; do not add a placeholder. */
export const FACEBOOK_PAGE_URL = 'https://www.facebook.com/profile.php?id=61596691006977';

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** The shared masthead menu. currentId is the page being rendered, or null. */
export function siteNav(pages, currentId) {
  return pages
    .map((p) =>
      p.id === currentId
        ? `<a href="#main" aria-current="page" data-page-link="${esc(p.id)}">${esc(p.nav)}</a>`
        : `<a href="${esc(p.path)}" data-page-link="${esc(p.id)}">${esc(p.nav)}</a>`,
    )
    .join('\n          ');
}

/** The brand link: the header words "LIME Signalworks" go to the LIME Signalworks website,
 *  in a new tab, the same as the lighthouse logo beside them (2026-12-09, owner: from the
 *  Keelwise site you must be able to get back to the LIME Signalworks website). */
export const brandLink = () =>
  'href="https://www.limesignalworks.com/" target="_blank" rel="noopener noreferrer"';

/** "Latest from the blog": the newest posts (up to three) or an honest empty state. */
export function blogStrip(posts) {
  const latest = [...posts.filter((p) => p.pinned), ...posts.filter((p) => !p.pinned)].slice(0, 3);
  const list = latest.length
    ? `<ul class="blog-strip__list" data-blog-strip-posts>${latest
        .map(
          (p) => `
              <li><a href="${esc(p.url)}"${/^\//.test(p.url) ? '' : NEW_WINDOW}><time datetime="${esc(p.date)}">${esc(p.date)}</time> <span>${esc(p.title)}</span></a></li>`,
        )
        .join('')}
            </ul>`
    : `<p class="blog-strip__empty" data-blog-strip-empty>No posts yet.</p>`;
  return `      <section class="section blog-strip" aria-labelledby="blog-strip-title" data-blog-strip>
        <div class="shell">
          <p class="label rule-after">LIME Signalworks · Blog</p>
          <h2 class="hn-h blog-strip__title" id="blog-strip-title">Latest from the blog</h2>
          ${list}
          <p class="btn-row"><a class="btn btn--ghost" href="/blog/">Visit the blog</a></p>
        </div>
      </section>`;
}

/** Footer links: Help, Download Rosie, Crew, and Harbor Crew, then Privacy, Terms, and the one results note. Same window; Crew is also in the main menu. Help and Download Rosie are not in the main menu. Facebook is the live social link and opens in a new window. Harbor Now pages omit it: those pages must not include digit runs or off-origin links, and the Page URL has a numeric id. */
export function legalNav({ social = true } = {}) {
  const socialNav = social
    ? `
          <nav class="foot__social" aria-label="Social">
            <a href="${FACEBOOK_PAGE_URL}"${NEW_WINDOW}>Facebook</a>
          </nav>`
    : '';
  return `<nav class="foot__support" aria-label="Help">
            <a href="/help/">Help</a>
            <a href="/try-keelwise-trading/">Download the Keelwise Trading server</a>
            <a href="/crew/">Crew</a>
            <a href="/harbor-crew/">Harbor Crew</a>
          </nav>
          <nav class="foot__legal" aria-label="Legal">
            <a href="/privacy/">Privacy Policy</a>
            <a href="/terms/">Terms of Use</a>
            <a href="/terms/#about-results">About results</a>
          </nav>${socialNav}`;
}

