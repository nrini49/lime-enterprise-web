/**
 * Checkout URLs for the LIME indicator bundle on /indicators/.
 *
 * The processor is Stripe Payment Links (no monthly fee). Jenny and Noal
 * are finishing the Stripe setup. Do not create the Stripe account from
 * this repository. Paste the live Payment Link URLs below when they
 * are ready. Empty values send the buyer to contact@limesignalworks.com
 * with a plan-specific subject, so a purchase request can be made now.
 *
 * Each Payment Link allows only three custom fields. Configure them on
 * the Stripe link, not as a form on this site:
 *   monthly — $99 a month for the six-script pack. Collect the buyer’s TradingView username.
 *   yearly  — $799 a year for the six-script pack. Collect the buyer’s TradingView username.
 *   singleMonthly — $22 a month for one tool. Collect the buyer’s TradingView username and which tool.
 *   singleYearly  — $179 a year for one tool. Collect the buyer’s TradingView username and which tool.
 *   gift    — $799 for one year. Collect the recipient’s name, the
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
  singleMonthly: '',
  singleYearly: '',
  gift: '',
};

const checkoutMail = (subject, body) =>
  'mailto:contact@limesignalworks.com?subject=' +
  encodeURIComponent(subject) +
  (body ? '&body=' + encodeURIComponent(body) : '');

const TRADINGVIEW_BODY = 'Please include your TradingView username so we can add your access.';
const SINGLE_BODY = 'Please include your TradingView username and which single tool you want so we can add your access.';

export const INDICATOR_CHECKOUT_MAILTO = {
  monthly: checkoutMail('LIME Indicators monthly $99', TRADINGVIEW_BODY),
  yearly: checkoutMail('LIME Indicators yearly $799', TRADINGVIEW_BODY),
  singleMonthly: checkoutMail('LIME Indicators single tool $22', SINGLE_BODY),
  singleYearly: checkoutMail('LIME Indicators single tool $179', SINGLE_BODY),
  gift: checkoutMail('LIME Indicators gift a year $799'),
};

/** A live Payment Link URL wins; otherwise the button opens an email. */
export function checkoutHref(url, key) {
  if (typeof url === 'string' && url.length) return url;
  return INDICATOR_CHECKOUT_MAILTO[key] || 'mailto:contact@limesignalworks.com';
}
