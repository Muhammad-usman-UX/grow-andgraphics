export interface PricingPlan {
  slug: string;
  name: string;
  priceUsd: number;
  period: string;
  tagline: string;
  /** Paddle Sandbox Price ID for this plan, used by checkout. */
  paddlePriceId: string;
  /** Only set when the studio has stated a per-period product limit. */
  productsPerPeriod?: string;
}

/**
 * The four plans, exactly as set by the studio. Plans are products only,
 * no services. Checkout is wired in Paddle Sandbox test mode only; no
 * real payment is taken and the free launch offer for single orders
 * is unchanged.
 */
export const pricingPlans: PricingPlan[] = [
  { slug: 'weekly', name: 'Weekly', priceUsd: 50, period: 'per week', tagline: 'Up to 10 products per week. Products only, no services.', paddlePriceId: 'pri_01m980egtehex6255fkm6dhq6m', productsPerPeriod: 'Up to 10 products' },
  { slug: 'monthly', name: 'Monthly', priceUsd: 100, period: 'per month', tagline: 'Up to 30 products per month. Products only, no services.', paddlePriceId: 'pri_01m980ep2sa22g5d8zjard6ac3', productsPerPeriod: 'Up to 30 products' },
  { slug: 'yearly', name: 'Yearly', priceUsd: 1000, period: 'per year', tagline: 'Up to 200 products per year. Products only, no services.', paddlePriceId: 'pri_01m980epjpcrn2p3pyt8y684zv', productsPerPeriod: 'Up to 200 products' },
  { slug: 'lifetime', name: 'Lifetime', priceUsd: 10000, period: 'one-time', tagline: 'Products only, no services.', paddlePriceId: 'pri_01m980eq12v4fafyh27xzm7pdh' },
];

export const PRICING_INCLUDED_SERVICES = [
  'Logo Design',
  'Instagram Post',
  'Facebook Banner',
  'UI/UX Audit',
] as const;

export function formatUsd(amount: number) {
  return `$${amount.toLocaleString('en-US')} USD`;
}
