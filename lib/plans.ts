/**
 * Plan tier definitions (display only — billing enforcement is a later phase).
 * See docs/UNIVERSAL_APP_PLAN.md §6.
 */

export type PlanId = 'basis' | 'plus' | 'pro';

export interface PlanTier {
  id: PlanId;
  name: string;
  priceMonthly: number; // EUR, 0 = free
  priceYearly: number;
  highlights: string[];
}

export const PLANS: PlanTier[] = [
  {
    id: 'basis',
    name: 'Basis',
    priceMonthly: 0,
    priceYearly: 0,
    highlights: [
      '5 hearts/day (refillable with study coins)',
      '100 energy cap, regenerates over time',
      'AI summaries & custom sets: 2/week',
      '50 flashcards/month',
      'All solo games + join live lobbies',
      'Standard light/dark themes',
      'Last opened chapter offline',
    ],
  },
  {
    id: 'plus',
    name: 'Plus',
    priceMonthly: 4.99,
    priceYearly: 39.99,
    highlights: [
      'Unlimited hearts & energy',
      'AI summaries & custom sets: 25/month',
      '500 flashcards/month',
      'Host friend lobbies',
      'All custom color themes + prof/student mode',
      'Download up to 10 books/chapters offline',
    ],
  },
  {
    id: 'pro',
    name: 'Pro Unlimited',
    priceMonthly: 9.99,
    priceYearly: 79.99,
    highlights: [
      'Everything in Plus',
      'Unlimited AI summaries, sets & flashcards',
      'Host large classroom lobbies',
      '2× study coins',
      'Exclusive Pro avatar borders',
      'Unlimited offline downloads + audio mode',
    ],
  },
];
