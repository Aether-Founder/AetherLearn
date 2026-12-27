import { afterEach, describe, expect, it, vi } from 'vitest';
import { gameMessageSchema, parseGateAnswer } from '@/lib/game-bridge';
import { signQuestion, verifyQuestion } from '@/lib/server/game-questions';

afterEach(() => vi.unstubAllEnvs());

describe('game bridge', () => {
  it('accepts supported events and rejects malformed answers', () => {
    expect(gameMessageSchema.safeParse({ source: 'runner', type: 'question', payload: {} }).success).toBe(true);
    expect(gameMessageSchema.safeParse({ source: 'runner', type: 'unknown' }).success).toBe(false);
    expect(parseGateAnswer({ questionId: 'ticket', choiceIndex: -1 })).toBeNull();
    expect(parseGateAnswer({ questionId: 'ticket', choiceIndex: 1 })).toEqual({ questionId: 'ticket', choiceIndex: 1 });
  });

  it('binds signed questions to a user and rejects tampering or expiry', () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-key');
    const ticket = { userId: 'user', setId: 'set', cardId: 'card', options: ['A', 'B'], expiresAt: Date.now() + 60000 };
    const id = signQuestion(ticket);
    expect(verifyQuestion(id, 'user')).toEqual(ticket);
    expect(verifyQuestion(id, 'other')).toBeNull();
    expect(verifyQuestion(id + 'x', 'user')).toBeNull();
    expect(verifyQuestion(signQuestion({ ...ticket, expiresAt: 0 }), 'user')).toBeNull();
  });
});
