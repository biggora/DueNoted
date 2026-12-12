import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';
import { comparePassword } from '@/lib/password';
import { signAccessToken, signRefreshToken } from '@/lib/jwt';
import { UserEntity } from '@/entities/User.entity';
import { hashToken } from '@/lib/token';
import { cookies } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('@/lib/password');
vi.mock('@/lib/jwt');
vi.mock('@/lib/token');
vi.mock('next/headers');

describe('POST /api/auth/login', () => {
  const mockCookieStore = {
    set: vi.fn(),
  };

  const mockEM = {
    findOne: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (cookies as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockCookieStore);
    (hashToken as Mock).mockReturnValue('hashed-token');
    mockEM.create.mockReturnValue({
      id: 'token-id',
    });
  });

  it('should return 200 and tokens on successful login', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      passwordHash: 'hashed-password',
      role: 'user',
    };

    mockEM.findOne.mockResolvedValue(mockUser);
    (comparePassword as Mock).mockResolvedValue(true);
    (signAccessToken as Mock).mockResolvedValue('access-token');
    (signRefreshToken as Mock).mockResolvedValue('refresh-token');

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'password123',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.user.id).toBe('1');
    expect(data.data.accessToken).toBe('access-token');
    expect(mockEM.findOne).toHaveBeenCalledWith(UserEntity, { email: 'test@example.com' });
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'token',
      'access-token',
      expect.objectContaining({
        httpOnly: true,
        maxAge: 15 * 60,
        path: '/',
      })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'refresh_token',
      'refresh-token',
      expect.objectContaining({
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60,
        path: '/',
      })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'remember_me',
      'false',
      expect.objectContaining({
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60,
        path: '/',
      })
    );
  });

  it('should not expose passwordHash or webhook targets in the response', async () => {
    mockEM.findOne.mockResolvedValue({
      id: '1',
      email: 'test@example.com',
      passwordHash: 'hashed-password',
      notificationWebhook: { url: 'https://hooks.example.com/x', secret: 's3cret' },
      notificationWebhooks: [{ id: 'a', url: 'https://hooks.example.com/y', secret: 's3cret' }],
    });
    (comparePassword as Mock).mockResolvedValue(true);
    (signAccessToken as Mock).mockResolvedValue('access-token');
    (signRefreshToken as Mock).mockResolvedValue('refresh-token');

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com', password: 'password123' }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data.user.id).toBe('1');
    expect(data.data.user).not.toHaveProperty('passwordHash');
    expect(data.data.user).not.toHaveProperty('notificationWebhook');
    expect(data.data.user).not.toHaveProperty('notificationWebhooks');
    expect(JSON.stringify(data)).not.toContain('s3cret');
  });

  it('should return 401 for invalid email', async () => {
    mockEM.findOne.mockResolvedValue(null);

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'wrong@example.com',
        password: 'password123',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Invalid credentials');
  });

  it('should keep the access-token cookie short-lived for remembered sessions', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      passwordHash: 'hashed-password',
      role: 'user',
    };

    mockEM.findOne.mockResolvedValue(mockUser);
    (comparePassword as Mock).mockResolvedValue(true);
    (signAccessToken as Mock).mockResolvedValue('access-token');
    (signRefreshToken as Mock).mockResolvedValue('refresh-token');

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'password123',
        remember: true,
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await POST(request, { params: Promise.resolve({}) } as any);

    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'token',
      'access-token',
      expect.objectContaining({
        maxAge: 15 * 60,
      })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'refresh_token',
      'refresh-token',
      expect.objectContaining({
        maxAge: 60 * 24 * 60 * 60,
      })
    );
    expect(mockCookieStore.set).toHaveBeenCalledWith(
      'remember_me',
      'true',
      expect.objectContaining({
        maxAge: 60 * 24 * 60 * 60,
      })
    );
  });

  it('should return 401 for invalid password', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      passwordHash: 'hashed-password',
    };

    mockEM.findOne.mockResolvedValue(mockUser);
    (comparePassword as Mock).mockResolvedValue(false);

    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'wrong-password',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Invalid credentials');
  });

  it('should return 400 for validation error', async () => {
    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'invalid-email',
        // password missing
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
