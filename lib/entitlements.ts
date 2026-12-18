// Entitlements & plan gating.
//
// The platform is completely free today. This module is the single seam where
// subscription plans will plug in later — feature checks go through
// `canAccess()` / `getPlan()` so billing never requires touching feature code.
//
// Future: a `subscriptions`/`plans` table + Stripe webhook will populate
// `users.plan` (or a `user_entitlements` table). Until then every user is
// 'free' and FREE_FEATURES covers the whole product.

export type PlanId = 'free' | 'pro';

export interface PlanLimits {
  maxStudySets: number;
  maxAiGenerationsPerDay: number;
  canClonePublicSets: boolean;
  canUseAiFeatures: boolean;
}

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: {
    maxStudySets: 50,
    maxAiGenerationsPerDay: 0,
    canClonePublicSets: true,
    canUseAiFeatures: false,
  },
  pro: {
    maxStudySets: -1, // unlimited
    maxAiGenerationsPerDay: 100,
    canClonePublicSets: true,
    canUseAiFeatures: true,
  },
};

export type Feature =
  | 'study_sets.create'
  | 'study_sets.clone'
  | 'ai.generate'
  | 'ai.tutor'
  | 'books.official';

const FEATURE_PLAN: Record<Feature, PlanId> = {
  'study_sets.create': 'free',
  'study_sets.clone': 'free',
  'ai.generate': 'pro',
  'ai.tutor': 'pro',
  'books.official': 'free',
};

const PLAN_RANK: Record<PlanId, number> = { free: 0, pro: 1 };

/**
 * Resolve a user's plan. Currently everyone is 'free'.
 * When billing lands, read the subscription here (single change site).
 */
export async function getPlan(_userId?: string | null): Promise<PlanId> {
  return 'free';
}

export async function getLimits(userId?: string | null): Promise<PlanLimits> {
  const plan = await getPlan(userId);
  return PLAN_LIMITS[plan];
}

export async function canAccess(feature: Feature, userId?: string | null): Promise<boolean> {
  const plan = await getPlan(userId);
  return PLAN_RANK[plan] >= PLAN_RANK[FEATURE_PLAN[feature]];
}
