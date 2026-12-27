import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({ user: vi.fn(), service: vi.fn(), rpc: vi.fn(), inventory: vi.fn() }));
vi.mock('@/lib/api-auth', () => ({ getApiUser: mocks.user, getServiceClient: mocks.service }));
import { POST } from '../route';

function request(body: unknown) {
  return new NextRequest('http://localhost/api/economy', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
}

beforeEach(() => {
  mocks.user.mockResolvedValue({ id: 'user-1' });
  mocks.rpc.mockResolvedValue({ data: { studyCoins: 20 }, error: null });
  mocks.inventory.mockResolvedValue({ data: [], error: null });
  mocks.service.mockReturnValue({
    rpc: mocks.rpc,
    from: () => ({ select: () => ({ eq: mocks.inventory }) }),
  });
});

describe('economy API', () => {
  it('requires authentication', async () => {
    mocks.user.mockResolvedValue(null);
    const response = await POST(request({ action: 'purchase', item: 'theme:aurora' }));
    expect(response.status).toBe(401);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('uses the server price and identity for purchases', async () => {
    const response = await POST(request({ action: 'purchase', item: 'theme:aurora', price: 1, userId: 'other' }));
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith('apply_economy_action', expect.objectContaining({
      p_user: 'user-1', p_price: 180, p_kind: 'theme',
    }));
  });

  it('rejects unknown products and invalid game sessions', async () => {
    expect((await POST(request({ action: 'purchase', item: 'unknown' }))).status).toBe(400);
    expect((await POST(request({ action: 'finish_game', score: 100 }))).status).toBe(400);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
