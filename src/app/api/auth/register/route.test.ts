import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';
import { hashPassword } from '@/lib/password';
import { signAccessToken, signRefreshToken } from '@/lib/jwt';
import { Mock } from 'vitest';

vi.mock('@/lib/db');
vi.mock('@/lib/password');
vi.mock('@/lib/jwt');

describe('POST /api/auth/register', () => {
  const mockEM = {
    findOne: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
    count: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  it('should return 201 and tokens on successful registration for the first user (admin)', async () => {
    const mockUser = {
      id: '1',
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'admin',
    };

    mockEM.count.mockResolvedValue(0);
    mockEM.findOne.mockResolvedValue(null);
    mockEM.create.mockReturnValue(mockUser);
    (hashPassword as Mock).mockResolvedValue('hashed-password');
    (signAccessToken as Mock).mockResolvedValue('access-token');
    (signRefreshToken as Mock).mockResolvedValue('refresh-token');

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'admin@example.com',
        password: 'password123',
        name: 'Admin User',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: {} } as any);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data.user.email).toBe('admin@example.com');
    expect(data.data.user.role).toBe('admin');
    expect(data.data.accessToken).toBe('access-token');
    expect(mockEM.persist).toHaveBeenCalled();
    expect(mockEM.flush).toHaveBeenCalled();
  });

  it('should return 201 and tokens on successful registration for a subsequent user', async () => {
    const mockUser = {
      id: '2',
      email: 'user@example.com',
      name: 'User',
      role: 'user',
      passwordHash: 'hashed-password',
      notificationWebhook: { url: 'https://hooks.example.com/x', secret: 's3cret' },
      notificationWebhooks: [{ id: 'a', url: 'https://hooks.example.com/y', secret: 's3cret' }],
    };

    mockEM.count.mockResolvedValue(1);
    mockEM.findOne.mockResolvedValue(null);
    mockEM.create.mockReturnValue(mockUser);
    (hashPassword as Mock).mockResolvedValue('hashed-password');
    (signAccessToken as Mock).mockResolvedValue('access-token');
    (signRefreshToken as Mock).mockResolvedValue('refresh-token');

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'user@example.com',
        password: 'password123',
        name: 'User',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: {} } as any);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data.user.email).toBe('user@example.com');
    expect(data.data.user.role).toBe('user');
    expect(data.data.user).not.toHaveProperty('passwordHash');
    expect(data.data.user).not.toHaveProperty('notificationWebhook');
    expect(data.data.user).not.toHaveProperty('notificationWebhooks');
    expect(JSON.stringify(data)).not.toContain('s3cret');
    expect(data.data.accessToken).toBe('access-token');
    expect(mockEM.persist).toHaveBeenCalled();
    expect(mockEM.flush).toHaveBeenCalled();
  });

  it('should return 409 if user already exists', async () => {
    mockEM.findOne.mockResolvedValue({ id: '1' });

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'existing@example.com',
        password: 'password123',
        name: 'Existing User',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(409);
    expect(data.success).toBe(false);
    expect(data.message).toBe('User already exists');
  });

  it('should return 400 for validation error', async () => {
    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'invalid-email',
        // password and name missing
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
