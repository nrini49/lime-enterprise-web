/**
 * Checkout URLs for the LIME indicator bundle on /indicators/.
 *
 * The processor is Stripe Payment Links (no monthly fee). Jenny and Noal
 * are finishing the Stripe setup. Do not create the Stripe account from
 * this repository. Paste the three live Payment Link URLs below when they
 * are ready. Empty values keep the sales-page buttons on #plans.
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
