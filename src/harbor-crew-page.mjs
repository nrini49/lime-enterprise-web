/**
 * Public page at /harbor-crew/: the story of the Harbor Crew shoulder patch,
 * the crew (first names and roles only), and the shirts.
 * Symbolism comes only from what the patch art shows, plus the crew's own notes
 * (Rosie is the lighthouse; LIME Signalworks is named for signals).
 * No checkout or pay button: shirts are by note to harborcrew@ (size, color, optional name tag).
 * No results claims, tickers, or dollar results.
 */

export const PAGE_FILE = 'harbor-crew/index.html';
export const PAGE_PATH = '/harbor-crew/';
export const PAGE_H1 = 'The Harbor Crew';
export const PAGE_TITLE = 'The Harbor Crew — LIME Signalworks';
export const PAGE_DESCRIPTION =
  'The story of the Harbor Crew patch, and the crew who rally around it. Harbor Crew shirts with the patch are about $25.';
export const HARBOR_CREW_EMAIL = 'harborcrew@limesignalworks.com';
export const PATCH_IMG = '/assets/img/harbor-crew/harbor-crew-patch.jpg';
export const SIZES = ['Small', 'Medium', 'Large', 'XL', '2XL', '3XL'];

export const SHIRTS = [
  { id: 'green', label: 'Green', src: '/assets/img/harbor-crew/shirt-green.jpg', alt: 'A green polo shirt with the Harbor Crew flag and shield patch on the sleeve, and small ribbon patches on the chest' },
  { id: 'blue', label: 'Blue', src: '/assets/img/harbor-crew/shirt-blue.jpg', alt: 'A blue polo shirt with the Harbor Crew flag and shield patch on the sleeve, and small ribbon patches on the chest' },
  { id: 'gray', label: 'Gray', src: '/assets/img/harbor-crew/shirt-gray.jpg', alt: 'A gray polo shirt with the Harbor Crew flag and shield patch on the sleeve, and small ribbon patches on the chest' },
  { id: 'black', label: 'Black', src: '/assets/img/harbor-crew/shirt-black.jpg', alt: 'A black polo shirt with the Harbor Crew flag and shield patch on the sleeve, and small ribbon patches on the chest' },
  { id: 'white', label: 'White', src: '/assets/img/harbor-crew/shirt-white.jpg', alt: 'A white polo shirt with the Harbor Crew flag and shield patch on the sleeve, and small ribbon patches on the chest' },
  { id: 'khaki', label: 'Khaki', src: '/assets/img/harbor-crew/shirt-khaki.jpg', alt: 'A khaki polo shirt with the Harbor Crew flag and shield patch on the sleeve, and small ribbon patches on the chest' },
];

export const CREW = [
  { id: 'noal', name: 'Noal', role: 'Founder and leader of the crew', bio: 'Founded the company. Designs the KW indicators and decides where Rosie goes next.' },
  { id: 'bubba', name: 'Bubba', role: 'Developer, second in command', bio: 'Builds Rosie and keeps her running.' },
  { id: 'dan', name: 'Dan', role: 'Sales and marketing', bio: 'Writes the pages, posts and videos; makes the artwork.' },
  { id: 'gump', name: 'Gump', role: 'Communications', bio: 'Writes Harbor Now, the guides and the welcome emails.' },
  { id: 'chocolate', name: 'Ms. Chocolate', role: 'Technical', bio: 'Knows the KW indicators inside and out.' },
  { id: 'jenny', name: 'Jenny', role: 'Business manager', bio: 'Runs the office: billing, the calendar, and your messages.' },
  { id: 'forrest', name: 'Forrest', role: 'Logs and follow-ups', bio: 'Keeps the Ship’s Log and every follow-up.' },
];

/**
 * The shared hover-panel stylesheet and script (assets/css/hover-panel.css, assets/js/hover-panel.js).
 * Until the site template loads them on every page (Gump's Harbor Now PR, #116), this page loads
 * them itself. Once the template has added them, <html> already has the class hover-panel-js
 * (set in the head), so the script is skipped here and never runs twice.
 * TODO after #116 merges: delete this block and the HOVER_PANEL_INCLUDE line below.
 */
const HOVER_PANEL_INCLUDE = `<link rel="stylesheet" href="/assets/css/hover-panel.css">
            <script>
              if (!document.documentElement.classList.contains('hover-panel-js')) {
                document.write('<script src="/assets/js/hover-panel.js"><\\/script>');
              }
            </script>`;

const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function renderHarborCrewPage() {
  return `
      <section class="section legal-page harbor-crew" aria-labelledby="page-title" data-harbor-crew>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">LIME Signalworks · Harbor Crew</p>
            <h1 id="page-title">${PAGE_H1}</h1>
            <p>Every crew needs something to rally around. Ours is a small embroidered shield.</p>
          </div>

          <div class="hc-story" id="the-patch">
            <figure class="hc-patch" data-harbor-crew-badge>
              <img src="${PATCH_IMG}" alt="The Harbor Crew patch: a small curved American flag above a navy and lime shield that reads LIME Signalworks, with an anchor, a lighthouse, glowing signal waves and a coil of rope, and a ribbon that reads Harbor Crew" width="630" height="917" loading="eager">
            </figure>
            <div class="hc-story__text">
              <h2>The story of the patch</h2>
              <ul class="hc-symbols" data-harbor-crew-symbols>
                <li><strong>The flag</strong> sits above the shield: proud and steady.</li>
                <li><strong>The anchor</strong> is the harbor, a steady place to come back to.</li>
                <li><strong>The lighthouse</strong> is Rosie. We keep her light shining.</li>
                <li><strong>The signal waves</strong> are the signals we’re named for, sent from our crew to you.</li>
                <li><strong>The rope</strong> is how we work: pulling together.</li>
                <li><strong>The ribbon</strong> says who we are: the Harbor Crew.</li>
              </ul>
              <p>We rally around this shield. It’s what we live for: a warm harbor where everyone feels looked after.</p>
            </div>
          </div>

          <div class="hc-crew" id="the-crew">
            <div class="hover-panel hc-crew-panel" data-harbor-crew-panel id="the-crew-panel">
              <div class="hover-panel__heading" data-harbor-crew-heading>
                <h2 id="the-crew-title">Meet the crew</h2>
                <p>LIME Signalworks is Noal and a crew of AI assistants, each with one job.</p>
                <ul class="hc-names" data-harbor-crew-names aria-label="The crew">
                  ${CREW.map((m) => `<li>${esc(m.name)}</li>`).join('\n                  ')}
                </ul>
                <p class="hc-crew-hint"><span class="hc-crew-hint__pointer">Rest your cursor here to see what each one does.</span><span class="hc-crew-hint__touch">Tap to see what each one does.</span></p>
              </div>
              <div class="hover-panel__body">
                <div class="hover-panel__inner">
                  <p>Rosie is the lighthouse. You’re at the helm.</p>
                  <div class="hc-crew__grid" data-harbor-crew-grid>
                    ${CREW.map(
                      (m) => `
                    <article class="hc-card" data-crew-member="${esc(m.id)}">
                      <h3>${esc(m.name)}</h3>
                      <p class="hc-card__role">${esc(m.role)}</p>
                      <p>${esc(m.bio)}</p>
                    </article>`,
                    ).join('')}
                  </div>
                </div>
              </div>
            </div>
            ${HOVER_PANEL_INCLUDE}
          </div>

          <div class="hc-shirts" id="shirts" data-harbor-crew-shirts>
            <h2>Harbor Crew shirts</h2>
            <p>Harbor Crew shirts with the patch are about $25. Want one? Send a note to ${HARBOR_CREW_EMAIL} with your shirt size and color.</p>
            <div class="hc-shirts__grid" data-harbor-crew-gallery>
              ${SHIRTS.map(
                (s) => `
              <figure class="hc-shirt" data-shirt-color="${esc(s.id)}">
                <img src="${esc(s.src)}" alt="${esc(s.alt)}" width="560" height="747" loading="lazy">
                <figcaption>${esc(s.label)}</figcaption>
              </figure>`,
              ).join('')}
            </div>
            <p><strong>Sizes:</strong> ${SIZES.join(', ')}.</p>
            <p><strong>Colors:</strong> ${SHIRTS.map((s) => s.label).join(', ')}.</p>
            <h3>Add a name tag</h3>
            <p>Optional: put your first name in your note for a small name tag.</p>
            <p class="btn-row"><a class="btn btn--ghost" href="#contact" data-harbor-crew-note>Write to us</a></p>
          </div>
        </div>
      </section>
`;
}
