import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';
import { UserEntity } from '@/entities/User.entity';

vi.mock('@/lib/db');
vi.mock('@/lib/token', () => ({
  generateResetToken: vi.fn(() => ({
    token: 'reset-token',
    hashedToken: 'hashed-reset-token',
    expiresAt: new Date(Date.now() + 3600000),
  })),
}));
vi.mock('@/lib/email', () => ({
  sendEmail: vi.fn(),
  isEmailConfigured: vi.fn(() => false),
}));

describe('POST /api/auth/forgot-password', () => {
  const mockEM = {
    findOne: vi.fn(),
    nativeUpdate: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  it('should return 200 for existing user email', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      name: 'Test User',
    };

    mockEM.findOne.mockResolvedValue(mockUser);
    mockEM.create.mockReturnValue({ id: 'token-1' });

    const request = new Request('http://localhost/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com' }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('If the email exists, a reset link has been sent');
    expect(mockEM.findOne).toHaveBeenCalledWith(UserEntity, { email: 'test@example.com' });
    expect(mockEM.persist).toHaveBeenCalled();
    expect(mockEM.flush).toHaveBeenCalled();
  });

  it('should return 200 even for non-existing email (prevent enumeration)', async () => {
    mockEM.findOne.mockResolvedValue(null);

    const request = new Request('http://localhost/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: 'nonexistent@example.com' }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('If the email exists, a reset link has been sent');
    expect(mockEM.persist).not.toHaveBeenCalled();
    expect(mockEM.flush).not.toHaveBeenCalled();
  });

  it('should return 400 for invalid email format', async () => {
    const request = new Request('http://localhost/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: 'invalid-email' }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Validation Error');
  });

  it('should return 400 for missing email', async () => {
    const request = new Request('http://localhost/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({}),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Validation Error');
  });
});
