/**
 * Checkout URLs for the indicator packs on /indicators/.
 *
 * The processor is Stripe Payment Links (no monthly fee). Jenny and Noal
 * are finishing the Stripe setup. Do not create the Stripe account from
 * this repository. Paste the live Payment Link URLs below when they
 * are ready. Empty values send the buyer to the site contact form, with
 * the pack and plan already selected, until those links are in place.
 *
 * Each Payment Link allows only three custom fields. Configure them on
 * the Stripe link, not as a form on this site:
 *   monthly — $69 a month. Collect the buyer’s TradingView username.
 *   yearly  — $559 a year. Collect the buyer’s TradingView username.
 *   gift    — $559 for one year. Collect the recipient’s name, the
 *             recipient’s email, and the gift note. Do not ask for a
 *             TradingView username on the gift link.
 *
 * After payment, send monthly and yearly buyers to /indicators/thanks/
 * and gift buyers to /indicators/gift-thanks/.
 *
 * Flip showGift in data/indicators-offer.json only after the gift URL works.
 */
export const INDICATOR_CHECKOUT = {
  'light-monthly': '',
  'light-yearly': '',
  'heavy-monthly': '',
  'heavy-yearly': '',
  gift: '',
  // Aliases for older checkout keys, mapped to LIME Harbor Master below.
  monthly: '',
  yearly: '',
  'weather-monthly': '',
  'weather-yearly': '',
  'harbor-monthly': '',
  'harbor-yearly': '',
};

export const INDICATOR_CONTACT_HREF = '/#contact';

/** Pack and plan used to pre-fill the footer contact form for a checkout key. */
export const CONTACT_PREFILL = {
  'light-monthly': { pack: 'lime-harbor-master', plan: 'monthly' },
  'light-yearly': { pack: 'lime-harbor-master', plan: 'yearly' },
  'heavy-monthly': { pack: 'lime-harbor-master', plan: 'monthly' },
  'heavy-yearly': { pack: 'lime-harbor-master', plan: 'yearly' },
  monthly: { pack: 'lime-harbor-master', plan: 'monthly' },
  yearly: { pack: 'lime-harbor-master', plan: 'yearly' },
  'weather-monthly': { pack: 'lime-harbor-master', plan: 'monthly' },
  'weather-yearly': { pack: 'lime-harbor-master', plan: 'yearly' },
  'harbor-monthly': { pack: 'lime-harbor-master', plan: 'monthly' },
  'harbor-yearly': { pack: 'lime-harbor-master', plan: 'yearly' },
};

/** A /?pack=&plan=#contact link, or /#contact when the key has no pack/plan. */
export function contactPrefillHref(key) {
  const pre = CONTACT_PREFILL[key];
  if (!pre || !pre.pack || !pre.plan) return INDICATOR_CONTACT_HREF;
  const pack = encodeURIComponent(pre.pack);
  const plan = encodeURIComponent(pre.plan);
  return `/?pack=${pack}&plan=${plan}#contact`;
}

/** A live Payment Link URL wins; otherwise the button pre-fills the contact form. */
export function checkoutHref(url, key) {
  if (typeof url === 'string' && url.length) return url;
  return contactPrefillHref(key);
}
