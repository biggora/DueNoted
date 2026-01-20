import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { cookies } from 'next/headers';

vi.mock('next/headers');

describe('POST /api/auth/logout', () => {
  const mockCookieStore = {
    delete: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (cookies as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockCookieStore);
  });

  it('should return 200 and clear cookies on successful logout', async () => {
    const response = await POST(new Request('http://localhost'), {
      params: Promise.resolve({}),
    } as never);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('Logged out successfully');
    expect(mockCookieStore.delete).toHaveBeenCalledWith('token');
    expect(mockCookieStore.delete).toHaveBeenCalledWith('refresh_token');
  });
});
