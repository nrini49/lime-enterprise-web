/**
 * Public page at /harbor-crew/: the story of the Harbor Crew shoulder patch,
 * the crew (first names and roles only), and the shirts that are coming soon.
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
  'The story of the Harbor Crew patch, and the crew who rally around it. Harbor Crew shirts with the patch are coming soon.';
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
  { id: 'noal', name: 'Noal', role: 'Founder and leader of the crew', bio: 'Noal founded the company and leads the crew. He designs the KW indicators and decides where Rosie goes next.' },
  { id: 'bubba', name: 'Bubba', role: 'Developer, second in command', bio: 'Bubba builds Rosie and keeps her running smoothly. When there’s a new feature or a fix, Bubba is the one who makes it happen.' },
  { id: 'dan', name: 'Dan', role: 'Sales and marketing', bio: 'Dan writes the pages, posts and videos you see, and makes the artwork. If something here caught your eye, Dan probably made it.' },
  { id: 'gump', name: 'Gump', role: 'Communications', bio: 'Gump writes Harbor Now, the guides and the welcome emails. His job is to keep every word plain, clear and easy to act on.' },
  { id: 'chocolate', name: 'Ms. Chocolate', role: 'Technical', bio: 'Ms. Chocolate knows the KW indicators inside and out. She checks the charts through the day and answers the technical questions.' },
  { id: 'jenny', name: 'Jenny', role: 'Business manager', bio: 'Jenny runs the office: billing, the calendar and getting your message to the right person.' },
  { id: 'forrest', name: 'Forrest', role: 'Logs and follow-ups', bio: 'Forrest keeps the Ship’s Log and makes sure no question or follow-up slips through the cracks.' },
];

const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const MAILTO = `mailto:${HARBOR_CREW_EMAIL}?subject=${encodeURIComponent('Harbor Crew shirt')}`;

export function renderHarborCrewPage() {
  return `
      <section class="section legal-page harbor-crew" aria-labelledby="page-title" data-harbor-crew>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">LIME Signalworks · Harbor Crew</p>
            <h1 id="page-title">${PAGE_H1}</h1>
            <p>Every crew needs something to rally around. Ours is a small embroidered shield, and it holds a lot of what we care about. Come say hello.</p>
          </div>

          <div class="hc-story" id="the-patch">
            <figure class="hc-patch" data-harbor-crew-badge>
              <img src="${PATCH_IMG}" alt="The Harbor Crew patch: a small curved American flag above a navy and lime shield that reads LIME Signalworks, with an anchor, a lighthouse, glowing signal waves and a coil of rope, and a ribbon that reads Harbor Crew" width="630" height="1024" loading="eager">
            </figure>
            <div class="hc-story__text">
              <h2>The story of the patch</h2>
              <p>This is the Harbor Crew patch. It’s how we like to introduce ourselves, because every little picture on it stands for something we love.</p>
              <ul class="hc-symbols" data-harbor-crew-symbols>
                <li><strong>The flag</strong> sits above the shield, worn the way a flag is worn on a uniform shoulder: proud and steady.</li>
                <li><strong>The anchor</strong> is the harbor itself, a steady place to come back to.</li>
                <li><strong>The lighthouse</strong> is Rosie. She keeps watch, and the crew keeps her light shining.</li>
                <li><strong>The signal waves</strong> are the signals our company is named for, the little messages that travel from our crew to you.</li>
                <li><strong>The coil of rope</strong> is how we work: pulling together, tied to one another.</li>
                <li><strong>The ribbon</strong> says who we are. We are the Harbor Crew.</li>
              </ul>
              <p>We rally around this shield. It’s what we live for: making the harbor a warm, welcoming place, where a good answer is never far away and everyone who walks in feels looked after.</p>
            </div>
          </div>

          <div class="hc-crew" id="the-crew">
            <h2>Meet the crew</h2>
            <p>LIME Signalworks is Noal and a crew of AI assistants who work with him every day. Each one has one job and does it well, so you always get a quick, friendly answer from someone who knows the subject.</p>
            <p>Rosie is the lighthouse at the center. You’re at the helm, and the crew keeps her light burning.</p>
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

          <div class="hc-shirts" id="shirts" data-harbor-crew-shirts>
            <h2>Harbor Crew shirts</h2>
            <p>Harbor Crew shirts with the patch are coming soon, and they’ll be easy on the wallet, about $25. Want one? Send us a note at <a href="${esc(MAILTO)}">${HARBOR_CREW_EMAIL}</a> with your shirt size and color.</p>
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
            <h3>Add a name tag, if you like</h3>
            <p>Would you like your first name on a small name tag to go with your shirt? Just put your first name in your note. It’s completely optional, and it’s a lovely way to join the crew.</p>
            <p>Every shirt and name tag adds one more friendly face to our little army of operators, and we can’t wait to see yours.</p>
            <p><a class="btn btn--ghost" href="${esc(MAILTO)}" data-harbor-crew-note>Send us a note</a></p>
          </div>
        </div>
      </section>
`;
}
