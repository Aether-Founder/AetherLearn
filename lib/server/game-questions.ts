import { createHmac, timingSafeEqual, randomInt } from 'crypto';

interface Ticket {
  userId: string;
  setId: string;
  cardId: string;
  options: string[];
  expiresAt: number;
}

function signature(data: string) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('Question signing is not configured');
  return createHmac('sha256', key).update('game-question:' + data).digest('base64url');
}

export function signQuestion(ticket: Ticket): string {
  const data = Buffer.from(JSON.stringify(ticket)).toString('base64url');
  return data + '.' + signature(data);
}

export function verifyQuestion(id: string, userId: string): Ticket | null {
  try {
    const [data, sig, extra] = id.split('.');
    if (!data || !sig || extra) return null;
    const expected = Buffer.from(signature(data));
    const actual = Buffer.from(sig);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const ticket = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as Ticket;
    if (ticket.userId !== userId || !Number.isFinite(ticket.expiresAt) || ticket.expiresAt < Date.now()
      || !Array.isArray(ticket.options) || ticket.options.length < 2 || ticket.options.length > 8) return null;
    return ticket;
  } catch { return null; }
}

export function shuffle<T>(values: T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
