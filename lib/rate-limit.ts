import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN }) : null;

export const rateLimits = redis ? {
  general: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(100, '60 s'), prefix: 'aether:general' }),
  auth: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(10, '60 s'), prefix: 'aether:auth' }),
  ai: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(5, '1 h'), prefix: 'aether:ai' }),
} : null;

import { NextRequest, NextResponse } from 'next/server';

export type RateLimitBucket = keyof NonNullable<typeof rateLimits>;

/**
 * Enforce a rate limit for an API route.
 * Returns a 429 NextResponse when limited, null when allowed.
 * Safe fallback: when Upstash env vars are absent (local dev), everything
 * is allowed — never blocks development.
 */
export async function rateLimitOrNull(
  request: NextRequest,
  bucket: RateLimitBucket
): Promise<NextResponse | null> {
  const limiter = rateLimits?.[bucket];
  if (!limiter) return null;

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    'unknown';

  const { success } = await limiter.limit(ip);
  if (success) return null;

  return NextResponse.json(
    { error: 'Too many requests, please try again later.' },
    { status: 429, headers: { 'Retry-After': '60' } }
  );
}
