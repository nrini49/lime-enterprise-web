/**
 * Checkout URLs for the LIME indicator bundle on /indicators/.
 *
 * The processor is Stripe Payment Links (no monthly fee). Jenny and Noal
 * are finishing the Stripe setup. Do not create the Stripe account from
 * this repository. Paste the three live Payment Link URLs below when they
 * are ready. Empty values send the buyer to contact@limesignalworks.com
 * with a plan-specific subject, so a purchase request can be made now.
 *
 * Each Payment Link allows only three custom fields. Configure them on
 * the Stripe link, not as a form on this site:
 *   monthly — $49 a month. Collect the buyer’s TradingView username.
 *   yearly  — $399 a year. Collect the buyer’s TradingView username.
 *   gift    — $399 for one year. Collect the recipient’s name, the
 *             recipient’s email, and the gift note. Do not ask for a
 *             TradingView username on the gift link.
 *
 * After payment, send monthly and yearly buyers to /indicators/thanks/
 * and gift buyers to /indicators/gift-thanks/.
 *
 * Flip showGift in data/indicators-offer.json only after the gift URL works.
 */
export const INDICATOR_CHECKOUT = {
  monthly: '',
  yearly: '',
  gift: '',
};

const checkoutMail = (subject, body) =>
  'mailto:contact@limesignalworks.com?subject=' +
  encodeURIComponent(subject) +
  (body ? '&body=' + encodeURIComponent(body) : '');

const TRADINGVIEW_BODY = 'Please include your TradingView username so we can add your access.';

export const INDICATOR_CHECKOUT_MAILTO = {
  monthly: checkoutMail('LIME Indicators monthly $49', TRADINGVIEW_BODY),
  yearly: checkoutMail('LIME Indicators yearly $399', TRADINGVIEW_BODY),
  gift: checkoutMail('LIME Indicators gift a year $399'),
};

/** A live Payment Link URL wins; otherwise the button opens an email. */
export function checkoutHref(url, key) {
  if (typeof url === 'string' && url.length) return url;
  return INDICATOR_CHECKOUT_MAILTO[key] || 'mailto:contact@limesignalworks.com';
}
