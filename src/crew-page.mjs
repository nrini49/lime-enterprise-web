/**
 * Public “Meet the Crew” page at /crew/.
 * Words from the approved intros (first names and public ranks only).
 * The private secretary is not listed. Portraits were not on hand, so each
 * card uses that person’s rank patch.
 */
const CREW = [
  {
    id: 'noal',
    name: 'Cmdr. Noal',
    rank: 'Commander',
    patch: '/assets/img/crew/cdr-noal.jpg',
    alt: 'Rank patch for Cmdr. Noal',
    bio: 'Noal founded the company and leads the crew. He designs the KW indicators and decides where the Keelwise Trading server goes next.',
  },
  {
    id: 'bubba',
    name: 'Chief Bubba',
    rank: 'Major, second in command',
    patch: '/assets/img/crew/maj-bubba.jpg',
    alt: 'Rank patch for Chief Bubba',
    bio: 'Bubba builds the Keelwise Trading server and keeps it running smoothly. When there’s a new feature or a fix, Bubba is the one who makes it happen.',
  },
  {
    id: 'dan',
    name: 'Lt. Dan',
    rank: 'First Lieutenant, sales and marketing',
    patch: '/assets/img/crew/1lt-dan.jpg',
    alt: 'Rank patch for Lt. Dan',
    bio: 'Dan writes the pages, posts and videos you see, and makes the artwork. If something here caught your eye, Dan probably made it.',
  },
  {
    id: 'gump',
    name: 'Ensign Gump',
    rank: 'Second Lieutenant, communications',
    patch: '/assets/img/crew/2lt-gump.jpg',
    alt: 'Rank patch for Ensign Gump',
    bio: 'Gump writes Harbor Now, the guides and the welcome emails. His job is to keep every word plain, clear and easy to act on.',
  },
  {
    id: 'chocolate',
    name: 'Ms. Chocolate',
    rank: 'Warrant Officer, technical',
    patch: '/assets/img/crew/wo1-ms-chocolate.jpg',
    alt: 'Rank patch for Ms. Chocolate',
    bio: 'Ms. Chocolate knows the KW indicators inside and out. She checks the charts through the day and answers the technical questions.',
  },
  {
    id: 'jenny',
    name: 'Ms. Jenny',
    rank: 'Business Manager',
    patch: '/assets/img/crew/ms-jenny.jpg',
    alt: 'Rank patch for Ms. Jenny',
    bio: 'Jenny runs the office: billing, the calendar and getting your message to the right person.',
  },
  {
    id: 'forrest',
    name: 'Ensign Forrest',
    rank: 'Seaman, logs and follow-ups',
    patch: '/assets/img/crew/sn-forrest.jpg',
    alt: 'Rank patch for Ensign Forrest',
    bio: 'Forrest keeps the Ship’s Log and makes sure no question or follow-up slips through the cracks.',
  },
];

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

function renderCard(member) {
  return `
            <article class="crew-card" data-crew-member="${esc(member.id)}">
              <img class="crew-card__patch" src="${esc(member.patch)}" alt="${esc(member.alt)}" width="311" height="402">
              <h2>${esc(member.name)}</h2>
              <p class="crew-card__rank">${esc(member.rank)}</p>
              <p>${esc(member.bio)}</p>
            </article>`;
}

export function renderCrewPage() {
  return `
      <section class="section crew-page" aria-labelledby="page-title" data-crew-page>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">LIME Signalworks · Crew</p>
            <h1 id="page-title">Meet the Crew</h1>
            <p>Meet the crew behind LIME Signalworks.</p>
          </div>

          <figure class="crew__hero">
            <img src="/assets/img/crew/rosie-center-stage.jpg" alt="The Keelwise Trading server at the center, with the Harbor Crew rank patches around its lighthouse" width="1024" height="1024">
          </figure>

          <div class="hover-panel hc-crew-panel crew-panel" data-crew-panel id="the-crew-panel">
            <div class="hover-panel__heading" data-crew-heading>
              <h2 id="the-crew-title">The crew</h2>
              <p>LIME Signalworks is Noal and a crew of AI assistants who work with him every day.</p>
              <ul class="hc-names" data-crew-names aria-label="The crew">
                ${CREW.map((m) => `<li>${esc(m.name)}</li>`).join('\n                ')}
              </ul>
              <p class="hc-crew-hint"><span class="hc-crew-hint__pointer">Rest your cursor here to see what each one does.</span><span class="hc-crew-hint__touch">Tap to see what each one does.</span></p>
            </div>
            <div class="hover-panel__body">
              <div class="hover-panel__inner">
                <p>Each one has one job and does it well, so you always get a quick, friendly answer from someone who knows the subject.</p>
                <p>The Keelwise Trading server is the lighthouse at the center. You’re at the helm, and the crew keeps its light burning.</p>
                <div class="crew__grid" data-crew-grid>
                  ${CREW.map(renderCard).join('')}
                </div>
              </div>
            </div>
          </div>

          <p class="crew__close">Have a question? Write to <a href="mailto:harborcrew@limesignalworks.com">harborcrew@limesignalworks.com</a>. A real answer comes back fast, warmly, from the crew member who knows it best.</p>
        </div>
      </section>
`;
}
