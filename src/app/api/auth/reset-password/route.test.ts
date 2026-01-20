import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';

vi.mock('@/lib/db');
vi.mock('@/lib/token', () => ({
  hashResetToken: vi.fn((token) => `hashed-${token}`),
}));
vi.mock('@/lib/password', () => ({
  hashPassword: vi.fn(() => 'new-hashed-password'),
}));

describe('POST /api/auth/reset-password', () => {
  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  it('should return 200 on successful password reset', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      passwordHash: 'old-hash',
    };

    const mockResetToken = {
      id: 'token-1',
      token: 'hashed-valid-token',
      used: false,
      user: mockUser,
    };

    mockEM.findOne.mockResolvedValue(mockResetToken);

    const request = new Request('http://localhost/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        token: 'valid-token',
        password: 'newpassword123',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('Password has been reset successfully');
    expect(mockResetToken.used).toBe(true);
    expect(mockUser.passwordHash).toBe('new-hashed-password');
    expect(mockEM.flush).toHaveBeenCalled();
  });

  it('should return 400 for invalid/expired token', async () => {
    mockEM.findOne.mockResolvedValue(null);

    const request = new Request('http://localhost/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        token: 'invalid-token',
        password: 'newpassword123',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Invalid or expired reset token');
  });

  it('should return 400 for missing token', async () => {
    const request = new Request('http://localhost/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        password: 'newpassword123',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Validation Error');
  });

  it('should return 400 for missing password', async () => {
    const request = new Request('http://localhost/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        token: 'valid-token',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Validation Error');
  });
});
