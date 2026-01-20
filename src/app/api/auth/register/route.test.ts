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
    persistAndFlush: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  it('should return 201 and tokens on successful registration', async () => {
    const mockUser = {
      id: '1',
      email: 'new@example.com',
      name: 'New User',
      role: 'user',
    };

    mockEM.findOne.mockResolvedValue(null);
    mockEM.create.mockReturnValue(mockUser);
    (hashPassword as Mock).mockResolvedValue('hashed-password');
    (signAccessToken as Mock).mockResolvedValue('access-token');
    (signRefreshToken as Mock).mockResolvedValue('refresh-token');

    const request = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
      }),
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await POST(request, { params: Promise.resolve({}) } as any);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data.user.email).toBe('new@example.com');
    expect(data.data.accessToken).toBe('access-token');
    expect(mockEM.persistAndFlush).toHaveBeenCalled();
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
