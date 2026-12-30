/**
 * Checkout URLs for the indicator packs on /indicators/ and /products/.
 *
 * The live Stripe Payment Links are in STRIPE_LINKS below, from the
 * 2026-12-07 runbook. Empty values still send the buyer to the site
 * contact form, with the pack and plan already selected. The gift URL
 * stays empty until that link is ready.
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
/**
 * Live Stripe Payment Links, from /workspace/business/stripe-runbook.md (2026-12-07).
 * The old March link (fZu8wQ5td7KMceM7ed6Ri03) is turned off and must never appear here.
 */
export const STRIPE_LINKS = {
  'light-monthly': 'https://buy.stripe.com/6oU3cw7Bl1mo7Ywaqp6Ri04',
  'light-yearly': 'https://buy.stripe.com/3cI00kcVFghi7YwgON6Ri05',
  'heavy-monthly': 'https://buy.stripe.com/aFa5kEg7R0ikceMdCB6Ri06',
  'heavy-yearly': 'https://buy.stripe.com/fZu8wQ4p98OQ6Usbut6Ri07',
  'rosie-start': 'https://buy.stripe.com/dRm5kE8Fp0ik92A7ed6Ri08',
  'rosie-maintenance': 'https://buy.stripe.com/5kQbJ24p91mo0w41TT6Ri09',
};

export const INDICATOR_CHECKOUT = {
  'light-monthly': STRIPE_LINKS['light-monthly'],
  'light-yearly': STRIPE_LINKS['light-yearly'],
  'heavy-monthly': STRIPE_LINKS['heavy-monthly'],
  'heavy-yearly': STRIPE_LINKS['heavy-yearly'],
  gift: '',
  // Aliases for older checkout keys, mapped to LIME Harbor Master below.
  monthly: STRIPE_LINKS['light-monthly'],
  yearly: STRIPE_LINKS['light-yearly'],
  'weather-monthly': STRIPE_LINKS['light-monthly'],
  'weather-yearly': STRIPE_LINKS['light-yearly'],
  'harbor-monthly': STRIPE_LINKS['heavy-monthly'],
  'harbor-yearly': STRIPE_LINKS['heavy-yearly'],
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
