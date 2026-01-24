import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { PATCH } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');
vi.mock('@/lib/password', () => ({
  comparePassword: vi.fn(),
  hashPassword: vi.fn(() => 'new-hashed-password'),
}));

describe('PATCH /api/auth/me/password', () => {
  const mockEM = {
    findOne: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
  };

  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  it('should return 200 on successful password change', async () => {
    const { comparePassword } = await import('@/lib/password');

    mockHeaders.get.mockReturnValue('user-1');
    const mockUser = {
      id: 'user-1',
      email: 'test@example.com',
      passwordHash: 'old-hash',
    };
    mockEM.findOne.mockResolvedValue(mockUser);
    (comparePassword as Mock).mockResolvedValue(true);

    const request = new Request('http://localhost/api/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify({
        currentPassword: 'oldpassword',
        newPassword: 'newpassword123',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await PATCH(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('Password changed successfully');
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const request = new Request('http://localhost/api/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify({
        currentPassword: 'oldpassword',
        newPassword: 'newpassword123',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await PATCH(request, { params: Promise.resolve({}) } as any);

    expect(response.status).toBe(401);
  });

  it('should return 400 when current password is incorrect', async () => {
    const { comparePassword } = await import('@/lib/password');

    mockHeaders.get.mockReturnValue('user-1');
    const mockUser = {
      id: 'user-1',
      email: 'test@example.com',
      passwordHash: 'old-hash',
    };
    mockEM.findOne.mockResolvedValue(mockUser);
    (comparePassword as Mock).mockResolvedValue(false);

    const request = new Request('http://localhost/api/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify({
        currentPassword: 'wrongpassword',
        newPassword: 'newpassword123',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await PATCH(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Current password is incorrect');
  });

  it('should return 400 when new password is too short', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const request = new Request('http://localhost/api/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify({
        currentPassword: 'oldpassword',
        newPassword: '123',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await PATCH(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Validation Error');
    expect(data.errors[0].message).toBe('New password must be at least 8 characters');
  });

  it('should return 400 when passwords are missing', async () => {
    mockHeaders.get.mockReturnValue('user-1');

    const request = new Request('http://localhost/api/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify({}),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await PATCH(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Validation Error');
    expect(data.errors).toBeDefined();
  });
});
