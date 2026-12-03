/**
 * Sales page body for /indicators/. Copy comes from data/indicators-offer.json.
 * Gift markup is rendered only when offer.showGift is true. Checkout hrefs come
 * from src/indicator-checkout.mjs; empty URLs go to /?pack=&plan=#contact so the footer form is pre-filled, until Stripe Payment Links are in place.
 */
import { NEW_WINDOW } from './site.mjs';
import { INDICATOR_CHECKOUT, checkoutHref } from './indicator-checkout.mjs';

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const checkoutAttrs = (url, key) => {
  const href = checkoutHref(url, key);
  const external = /^(https?:)?\/\//i.test(href);
  return `href="${esc(href)}"${external ? NEW_WINDOW : ''}`;
};

function renderPlans(plans) {
  return plans
    .map((plan) => {
      const url = INDICATOR_CHECKOUT[plan.checkoutKey];
      return `
            <article class="panel plan-card" data-plan="${esc(plan.id)}">
              <div class="panel__head">
                <p class="label">${esc(plan.label)}</p>
              </div>
              <p class="price-hero">
                <span class="price-hero__amount">${esc(plan.price)}</span>
                <span class="price-hero__term">${esc(plan.period)}</span>
              </p>
              <p class="panel__note">${esc(plan.note)}</p>
              <p class="btn-row"><a class="btn btn--primary" ${checkoutAttrs(url, plan.checkoutKey)} data-checkout="${esc(plan.id)}">${esc(plan.button)}</a></p>
            </article>`;
    })
    .join('');
}

function renderPackTools(tools = []) {
  if (!tools.length) return '';
  return `<ul class="gallery gallery--offer">
            ${tools
              .map(
                (tool) => `
            <li class="artwork">
              <h3>${esc(tool.name)}</h3>
              <p>${esc(tool.text)}</p>
              ${tool.useLine ? `<p>${esc(tool.useLine)}</p>` : ''}
              ${tool.href ? `<p><a href="${esc(tool.href)}"${NEW_WINDOW}>${esc(tool.linkLabel || 'View on TradingView')}</a></p>` : ''}
            </li>`,
              )
              .join('')}
          </ul>`;
}

function renderPacks(offer) {
  const packs = offer.packs && offer.packs.length ? offer.packs : null;
  if (!packs) {
    return `
          <div class="plan-grid">
            ${renderPlans(offer.plans)}
          </div>
            ${renderTermsLine(offer)}
          <p>${esc(offer.rosieIncluded)}</p>`;
  }
  const blocks = packs
    .map((pack) => {
      const benefit = pack.showHarborBenefit ? renderLinkedLine(offer.harborBenefit, 'pack-benefit', 'data-harbor-benefit') : '';
      const after = pack.afterPlans ? `<p>${esc(pack.afterPlans)}</p>` : '';
      return `
          <article class="pack" id="${esc(pack.id)}-pack" data-pack="${esc(pack.id)}">
            <div class="section__head">
              <p class="label rule-after">${esc(pack.name)}</p>
              <h3>${esc(pack.name)}</h3>
              <p>${esc(pack.intro)}</p>
            </div>
            ${renderPackTools(pack.tools)}
${benefit}
            <div class="plan-grid">
              ${renderPlans(pack.plans)}
            </div>
            ${after}
          </article>`;
    })
    .join('');
  return `${blocks}
            ${renderTermsLine(offer)}`;
}

function renderGift(offer) {
  if (!offer.showGift) return '';
  const url = INDICATOR_CHECKOUT.gift;
  const paras = offer.gift.body.map((p) => `<p>${esc(p)}</p>`).join('\n            ');
  return `
      <section class="section" id="gift" aria-labelledby="gift-title" data-gift>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Give a year</p>
            <h2 id="gift-title">${esc(offer.gift.heading)}</h2>
            ${paras}
          </div>
          <p class="btn-row"><a class="btn btn--ghost" ${checkoutAttrs(url, "gift")} data-checkout="gift">${esc(offer.gift.button)}</a></p>
        </div>
      </section>`;
}

function renderFaq(offer) {
  const items = [...offer.faq];
  if (offer.showGift) {
    const afterCancel = items.findIndex((item) => item.q === 'Can I cancel?');
    const at = afterCancel === -1 ? items.length : afterCancel + 1;
    items.splice(at, 0, offer.giftFaq);
  }
  return items
    .map(
      (item) => `
            <div class="faq__item">
              <h3 class="faq__q">${esc(item.q)}</h3>
              <p class="faq__a">${esc(item.a)}</p>
            </div>`,
    )
    .join('');
}



function renderLinkedLine(line, className = '', attr = '') {
  if (!line || !line.text) return '';
  const cls = className ? ` class="${className}"` : '';
  const extra = attr ? ` ${attr}` : '';
  if (!line.href || !line.linkText) return `          <p${cls}${extra}>${esc(line.text)}</p>`;
  const href = line.href;
  const external = /^(https?:)?\/\//i.test(href);
  const attrs = `href="${esc(href)}"${external ? NEW_WINDOW : ''}`;
  const i = line.text.indexOf(line.linkText);
  if (i === -1) return `          <p${cls}${extra}><a ${attrs}>${esc(line.linkText)}</a> ${esc(line.text)}</p>`;
  const before = line.text.slice(0, i);
  const after = line.text.slice(i + line.linkText.length);
  return `          <p${cls}${extra}>${esc(before)}<a ${attrs}>${esc(line.linkText)}</a>${esc(after)}</p>`;
}

function renderTermsLine(offer) {
  if (!offer.termsLine || !offer.termsHref) return '';
  const linkText = offer.termsLinkText || 'terms';
  const i = offer.termsLine.indexOf(linkText);
  if (i === -1) return `          <p class="plan-terms">${esc(offer.termsLine)}</p>`;
  const before = offer.termsLine.slice(0, i);
  const after = offer.termsLine.slice(i + linkText.length);
  return `          <p class="plan-terms">${esc(before)}<a href="${esc(offer.termsHref)}">${esc(linkText)}</a>${esc(after)}</p>`;
}

export function renderIndicatorConfirmation(copy) {
  const paras = copy.body.map((p) => `<p>${esc(p)}</p>`).join('\n            ');
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-confirm>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Indicators</p>
            <h1 id="page-title">${esc(copy.heading)}</h1>
            ${paras}
            <p class="plan-terms">Cancel, refund, and related rules are in the <a href="/terms/#indicators">terms</a>.</p>
          </div>
          <p class="btn-row">
            <a class="btn btn--primary" href="/indicators/">Back to the indicators</a>
            <a class="btn btn--ghost" href="#contact">Call or email LIME Signalworks</a>
          </p>
        </div>
      </section>
`;
}

export function renderIndicatorsOffer(offer) {
  const steps = (offer.showGift ? offer.accessStepsWithGift : offer.accessSteps)
    .map((step, i) => `
            <li>
              <p class="label">Step ${i + 1}</p>
              <p>${esc(step)}</p>
            </li>`)
    .join('');
  const close = offer.showGift ? offer.closeWithGift : offer.close;
  const hasPacks = Boolean(offer.packs && offer.packs.length);

  return `
      <section class="section" id="bundle" aria-labelledby="bundle-title">
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">What you get</p>
            <h2 id="bundle-title">What you get</h2>
            <p>${esc(offer.opening)}</p>
${renderLinkedLine(offer.openingInvite, '', 'data-opening-invite')}
            <p>${esc(offer.bundleIntro)}</p>
            <p data-kw-alerts-link>Watch <a href="/meet-the-kw-alerts/">Meet the KW alerts</a> for a short look at each tool.</p>
          </div>
          ${hasPacks ? '' : `<ul class="gallery gallery--offer">
            ${(offer.tools || [])
              .map(
                (tool) => `
            <li class="artwork">
              <h3>${esc(tool.name)}</h3>
              <p>${esc(tool.text)}</p>
              ${tool.useLine ? `<p>${esc(tool.useLine)}</p>` : ''}
              ${tool.href ? `<p><a href="${esc(tool.href)}"${NEW_WINDOW}>${esc(tool.linkLabel || 'View on TradingView')}</a></p>` : ''}
            </li>`,
              )
              .join('')}
          </ul>
${renderLinkedLine(offer.harborBenefit, 'pack-benefit', 'data-harbor-benefit')}
          <p>${esc(offer.sourceNote)}</p>`}
          ${hasPacks ? `<p>${esc(offer.sourceNote)}</p>` : ''}
        </div>
      </section>
      <section class="section" id="plans" aria-labelledby="plans-title">
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Price</p>
            <h2 id="plans-title">${esc(offer.plansHeading || 'Price')}</h2>
          </div>
          ${renderPacks(offer)}
        </div>
      </section>${renderGift(offer)}
      <section class="section" id="access" aria-labelledby="access-title">
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Access</p>
            <h2 id="access-title">${esc(offer.accessHeading)}</h2>
          </div>
          <ol class="stages">
            ${steps}
          </ol>
          <p data-plan-limits>${esc(offer.accessNote)}</p>
        </div>
      </section>
      <section class="section" id="rosie-upsell" aria-labelledby="rosie-upsell-title">
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Rosie</p>
            <h2 id="rosie-upsell-title">${esc(offer.rosieHeading)}</h2>
${renderLinkedLine(offer.rosiePointer, '', 'data-rosie-pointer')}
            <p>${esc(offer.rosieBody)}</p>
          </div>
        </div>
      </section>
      <section class="section section--cta" id="close" aria-labelledby="close-title">
        <div class="shell">
          <div class="section__head">
            <h2 id="close-title">Choose a plan</h2>
            <p>${esc(close)}</p>
          </div>
          <p class="btn-row cta-final__row">
            <a class="btn btn--primary" href="#plans">Choose a plan</a>
            <a class="btn btn--ghost" href="#contact">Call or email LIME Signalworks</a>
          </p>
          <p class="offer-risk" data-risk-note>${esc(offer.risk)}</p>
        </div>
      </section>
      <section class="section" id="faq" aria-labelledby="faq-title">
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Questions</p>
            <h2 id="faq-title">Questions</h2>
          </div>
          <div class="faq" data-faq>
            ${renderFaq(offer)}
          </div>
        </div>
      </section>
`;
}
