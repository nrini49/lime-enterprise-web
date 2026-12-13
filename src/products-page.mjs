/**
 * Public Products page at /products/ (2026-12-07, Noal: the products and Stripe sales
 * page belongs on keelwisetrading.com). Copy: /workspace/kw-sales-page/copy.md.
 *
 * Every button opens a live Stripe Payment Link from src/indicator-checkout.mjs
 * (STRIPE_LINKS). Facts come only from the Stripe runbook and the site's existing copy.
 * Panels start closed and open on rollover (hover-panel), with no caret.
 * Rules: no "paper" (say practice), Rosie has no capability to move money, margin wording
 * is the cash-only-to-start line, no third-party names.
 */
import { NEW_WINDOW } from './site.mjs';
import { STRIPE_LINKS } from './indicator-checkout.mjs';

export const PAGE_FILE = 'products/index.html';
export const PAGE_PATH = '/products/';
export const PAGE_H1 = 'Keelwise Trading Products and Plans';
export const PAGE_TITLE = 'Keelwise Trading Products and Plans — LIME Signalworks';
export const PAGE_DESCRIPTION =
  'Choose Harbor Light, Harbor Heavy, or the Keelwise Trading server. Pick monthly or yearly, then check out on Stripe.';
export const HARBOR_CREW_EMAIL = 'harbor@limesignalworks.com';

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

// Installation service (2026-12-13): order buttons open Jenny's Stripe Payment Links in a new tab.
const INSTALL_STRIPE_LINKS = {
  'tune-up': 'https://buy.stripe.com/4gM14o8Fpghi2Ec4216Ri0d',
  'done-for-you': 'https://buy.stripe.com/14A14ocVF7KM5Qo4216Ri0b',
  care: 'https://buy.stripe.com/6oUbJ2aNxfde2Ec8ih6Ri0c',
};
const installOrder = (tier, label) =>
  `<a class="btn btn--primary" href="${esc(INSTALL_STRIPE_LINKS[tier])}"${NEW_WINDOW} data-install-order="${tier}">${esc(label)}</a>`;

const buy = (key, label) =>
  `<a class="btn btn--primary" href="${esc(STRIPE_LINKS[key])}"${NEW_WINDOW} data-checkout="${esc(key)}">${esc(label)}</a>`;

function planCard({ key, label, price, period, lines, button }) {
  return `
              <article class="panel plan-card" data-plan="${esc(key)}">
                <div class="panel__head">
                  <p class="label">${esc(label)}</p>
                </div>
                <p class="price-hero">
                  <span class="price-hero__amount">${esc(price)}</span>
                  <span class="price-hero__term">${esc(period)}</span>
                </p>
                <p class="panel__note">${esc(lines)}</p>
                <p class="btn-row">${buy(key, button)}</p>
              </article>`;
}

function harborPack({ id, name, intro, panelHeading, items, plans }) {
  return `
          <article class="pack" id="${id}-pack" data-pack="${id}">
            <div class="section__head">
              <p class="label rule-after">${name}</p>
              <h3>${name}</h3>
              <p>${intro}</p>
            </div>
            <div class="plan-grid">${plans.map(planCard).join('')}
            </div>
            <div class="hover-panel" data-products-panel="${id}">
              <div class="hover-panel__heading">
                <h4>${panelHeading}</h4>
              </div>
              <div class="hover-panel__body">
                <div>
                  <ul>
                    ${items.map((t) => `<li>${t}</li>`).join('\n                    ')}
                  </ul>
                </div>
              </div>
            </div>
          </article>`;
}

export function renderProductsPage() {
  const light = harborPack({
    id: 'light',
    name: 'Harbor Light',
    intro: 'Three chart tools for TradingView, with the Harbor Now daily market note.',
    panelHeading: 'What’s in Harbor Light',
    items: [
      '<strong>KW Color Weather™:</strong> a regime panel for a stock or ETF chart, with a short table of the current weather reading.',
      '<strong>KW Sniper™:</strong> checks the daily trend and the major indexes first, then marks the spots on the 5-minute chart where its rules line up, with a stop area and a target level marked by its rules.',
      '<strong>KW Exhaustion™ + KW Rubber Band™:</strong> one script, two readings.',
      'The Harbor Now daily market note.',
    ],
    plans: [
      {
        key: 'light-monthly',
        label: 'Monthly',
        price: '$69',
        period: 'a month',
        lines: 'Cancel any time. You keep access until the end of the period you have paid for.',
        button: 'Get Harbor Light · $69 a month',
      },
      {
        key: 'light-yearly',
        label: 'Yearly',
        price: '$559',
        period: 'a year',
        lines: '32% off. Pay for eight months, get twelve.',
        button: 'Get Harbor Light · $559 a year',
      },
    ],
  });
  const heavy = harborPack({
    id: 'heavy',
    name: 'Harbor Heavy',
    intro: 'All six chart tools for TradingView, with the Harbor Now daily market note.',
    panelHeading: 'What’s in Harbor Heavy',
    items: [
      'Everything in Harbor Light.',
      '<strong>KW Notify™:</strong> alert conditions named BUY, EXIT and TRIM, which mark study points on your chart. Each alert is a lesson prompt to look and learn.',
      '<strong>KW ScalpAlert+™:</strong> an overlay table of up to ten symbols at a glance, with a short-term reading for each (rising, falling or neutral), like a watch list you can scan.',
      '<strong>KW Swing+™:</strong> an overlay that marks places where several swing conditions meet, with a small status table showing which conditions are on.',
      'The Harbor Now daily market note.',
    ],
    plans: [
      {
        key: 'heavy-monthly',
        label: 'Monthly',
        price: '$99',
        period: 'a month',
        lines: 'Cancel any time. You keep access until the end of the period you have paid for.',
        button: 'Get Harbor Heavy · $99 a month',
      },
      {
        key: 'heavy-yearly',
        label: 'Yearly',
        price: '$799',
        period: 'a year',
        lines: '32% off. Pay for eight months, get twelve.',
        button: 'Get Harbor Heavy · $799 a year',
      },
    ],
  });

  return `
      <section class="section legal-page" aria-labelledby="page-title" data-products>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">LIME Signalworks · Products</p>
            <h1 id="page-title">${PAGE_H1}</h1>
            <p>Welcome aboard. Choose what fits you, then press the button.</p>
            <p>Checkout opens on Stripe’s own page.</p>
            <ul data-products-list>
              <li><a href="#harbor">Harbor Light and Harbor Heavy, Keelwise Trading chart tools for TradingView. Choose which ones you want. Save $$ on three or more.</a></li>
              <li><a href="#rosie">The Keelwise Trading server</a></li>
              <li><a href="#server-maintenance">Keelwise Trading server maintenance</a></li>
              <li><a href="#installation">Custom professional installation</a></li>
              <li>Alerts, one at a time or as a group for a better price</li>
              <li><a href="/harbor-now/">Harbor Now, a free public service</a></li>
              <li>Harbor Now by email, with alerts</li>
            </ul>
          </div>
        </div>
      </section>
      <section class="section" id="harbor" aria-labelledby="harbor-title" data-products-harbor>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Chart tools</p>
            <h2 id="harbor-title">Harbor Light and Harbor Heavy</h2>
            <p>Chart tools for TradingView. Pick monthly or yearly.</p>
          </div>${light}${heavy}
          <div class="section__head" id="harbor-next">
            <h3>After you check out</h3>
            <ul>
              <li>Stripe asks for your TradingView username.</li>
              <li>We add it to the invite-only scripts, usually the same day, and send a welcome email.</li>
              <li>In TradingView, open a chart, choose Indicators, and find the tools under Invite-only Scripts.</li>
            </ul>
            <p>To run all six of our indicators on one chart, use TradingView Plus or higher. Essential shows up to 5, and a free account shows up to 2, without alerts.</p>
            <p>See every tool on the <a href="/indicators/">Indicators page</a>. See <a href="/terms/#indicators">terms and the 7-day refund</a>.</p>
          </div>
        </div>
      </section>
      <section class="section" id="rosie" aria-labelledby="rosie-title" data-products-rosie>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">The Keelwise Trading server</p>
            <h2 id="rosie-title">The Keelwise Trading server</h2>
            <p>The Keelwise Trading server runs on your own Windows PC and follows its written rules. It keeps a protective stop at your broker on every buy it makes. You supervise, and you can stop it at any time.</p>
          </div>
          <div class="plan-grid">
            <article class="panel plan-card" data-plan="rosie-start">
              <div class="panel__head">
                <p class="label">Start the Keelwise Trading server</p>
              </div>
              <p class="price-hero">
                <span class="price-hero__amount">$1</span>
                <span class="price-hero__term">for your first month, in practice mode</span>
              </p>
              <ul>
                <li>Then $183.33 a month, from day 30.</li>
                <li>18 payments in all, $3,300 total.</li>
                <li>Checkout asks for your broker (Schwab, tastytrade or OANDA). A TradingView account is optional. It's good to have one, and we suggest learning to use it, but the Keelwise Trading server is all you need.</li>
              </ul>
              <p class="btn-row">${buy('rosie-start', 'Start the Keelwise Trading server · $1 first month')}</p>
            </article>
            <article class="panel plan-card" id="server-maintenance" data-plan="rosie-maintenance">
              <div class="panel__head">
                <p class="label">Keelwise Trading server maintenance</p>
              </div>
              <p class="price-hero">
                <span class="price-hero__amount">$330</span>
                <span class="price-hero__term">a year, after your 18 monthly payments</span>
              </p>
              <ul>
                <li>For members of the Keelwise Trading server who have finished their 18 payments.</li>
                <li>Covers software updates and the daily market report.</li>
              </ul>
              <p class="btn-row">${buy('rosie-maintenance', 'Keelwise Trading server maintenance · $330 a year')}</p>
            </article>
          </div>
          <div class="hover-panel" data-products-panel="rosie">
            <div class="hover-panel__heading">
              <h4>What comes with the Keelwise Trading server</h4>
            </div>
            <div class="hover-panel__body">
              <div>
                <ul>
                  <li>Harbor Heavy is included at no extra charge.</li>
                  <li>The Keelwise Trading server on your computer, for a personal account you care about.</li>
                  <li>The daily market report, and setup help by email.</li>
                </ul>
              </div>
            </div>
          </div>
          <div class="section__head" id="rosie-notes">
            <p>Forex through OANDA is built into every Keelwise Trading server, right alongside Schwab for stocks and ETFs and tastytrade for options and futures. Everything is included from day one. Use what you need, and skip what you don't. Forex and futures use margin; we suggest at least $3,000 for live forex and $5,000 for futures. You decide what to use, when, and how much. OANDA and tastytrade both have free practice accounts.</p>
            <p>The Keelwise Trading server has no capability to withdraw, transfer or send anybody's money.</p>
            <p>Want to see it first? <a href="/try-keelwise-trading/">Download the Keelwise Trading server</a> and see it in practice mode. Or see <a href="/how-keelwise-trading-works/">how Keelwise Trading works</a>.</p>
            <p>See <a href="/terms/#refunds">terms and the 7-day refund</a>.</p>
          </div>
        </div>
      </section>
      <section class="section" id="installation" aria-labelledby="installation-title" data-products-installation>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Installation service</p>
            <h2 id="installation-title">Custom professional installation</h2>
            <p>Prefer we set it up for you? Our team connects to your PC remotely, with your permission, and does the technical work for you.</p>
          </div>
          <div class="plan-grid">
            <article class="panel plan-card" data-plan="tune-up">
              <div class="panel__head">
                <p class="label">Keelwise Trading PC Tune-Up</p>
              </div>
              <p class="price-hero">
                <span class="price-hero__amount">$139</span>
                <span class="price-hero__term">one-time</span>
              </p>
              <p class="panel__note">Perfect if you’d rather not deal with the technical side. Get your computer ready for trading. We connect remotely, with your permission, and clear out junk and unwanted programs, install your Windows updates, fix Wi-Fi troubles, and add our security settings. Then we install the Keelwise Trading server and connect it to your Schwab or tastytrade account, so your first 30 days start smoothly, without the usual setup bumps. You can sit back and watch, or go enjoy a cup of coffee.</p>
              <p class="btn-row">${installOrder('tune-up', 'Order the PC Tune-Up · $139')}</p>
            </article>
            <article class="panel plan-card" data-plan="done-for-you">
              <div class="panel__head">
                <p class="label">Keelwise Trading Done-for-You Setup</p>
              </div>
              <p class="price-hero">
                <span class="price-hero__amount">$399</span>
                <span class="price-hero__term">one-time</span>
              </p>
              <p class="panel__note">For Keelwise Trading server customers. Let us do the technical work for you.</p>
              <ul>
                <li>Everything in the Keelwise Trading PC Tune-Up.</li>
                <li>Install the Keelwise Trading server.</li>
                <li>Connect it to your Schwab, tastytrade and OANDA accounts.</li>
                <li>A guided walkthrough of your Schwab app setup, step by step, at your pace.</li>
                <li>3 weeks of remote support by Chrome Remote Desktop.</li>
              </ul>
              <p class="panel__note">The Keelwise Trading server license is priced separately.</p>
              <p class="btn-row">${installOrder('done-for-you', 'Order Done-for-You Setup · $399')}</p>
            </article>
            <article class="panel plan-card" data-plan="care">
              <div class="panel__head">
                <p class="label">Keelwise Trading Care</p>
              </div>
              <p class="price-hero">
                <span class="price-hero__amount">$39</span>
                <span class="price-hero__term">a month</span>
              </p>
              <p class="panel__note">Keep a friendly helper close by for your trading computer and the Keelwise Trading server.</p>
              <ul>
                <li>Up to 2 remote support sessions a month, after the first 3 weeks.</li>
                <li>Help with updates, settings, and anything that isn’t behaving the way it should.</li>
                <li>Month to month. You can stop anytime.</li>
              </ul>
              <p class="btn-row">${installOrder('care', 'Start Keelwise Trading Care · $39 a month')}</p>
            </article>
          </div>
          <div class="section__head" id="installation-notes">
            <h3>Good to know</h3>
            <ul>
              <li>Support is by Chrome Remote Desktop only.</li>
              <li>Our work is purely technical. We install and configure, and you make every trading choice.</li>
              <li>You keep your own passwords and keys.</li>
              <li>Please be on hand during the session: you, or whoever holds the PC admin password.</li>
            </ul>
            <p><strong>Extra help, $95 an hour.</strong> Need a little more help? We’re glad to lend a hand for $95 an hour, with a 30-minute minimum. We’ll always tell you the cost and get your OK before we begin, and we invoice after the work.</p>
            <p>To order, press a button above or write ${HARBOR_CREW_EMAIL}.</p>
          </div>
        </div>
      </section>
      <section class="section section--cta" id="close" aria-labelledby="close-title">
        <div class="shell">
          <div class="section__head">
            <h2 id="close-title">Questions?</h2>
            <p>We are happy to help. Write ${HARBOR_CREW_EMAIL}.</p>
          </div>
          <p class="btn-row cta-final__row"><a class="btn btn--ghost" href="#contact">Write to us</a></p>
          <p class="offer-risk" data-risk-note>Trading has risk. This is for learning and education.</p>
        </div>
      </section>
`;
}
