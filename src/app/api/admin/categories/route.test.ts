import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');

describe('POST /api/admin/categories', () => {
  const mockEM = {
    create: vi.fn(),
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

  it('should return 201 on successful system category creation', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });

    const newCategory = {
      id: 'cat-1',
      name: 'Entertainment',
      color: '#FF0000',
      icon: '🎬',
      isSystem: true,
    };
    mockEM.create.mockReturnValue(newCategory);

    const request = new Request('http://localhost/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Entertainment',
        color: '#FF0000',
        icon: '🎬',
      }),
    });

    const response = await POST(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data.name).toBe('Entertainment');
    expect(mockEM.persist).toHaveBeenCalled();
    expect(mockEM.flush).toHaveBeenCalled();
  });

  it('should return 401 when not admin', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'user-1';
      if (key === 'x-user-role') return 'user';
      return null;
    });

    const request = new Request('http://localhost/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Entertainment',
        color: '#FF0000',
      }),
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const request = new Request('http://localhost/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Entertainment',
        color: '#FF0000',
      }),
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });

  it('should return 400 for validation error', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });

    const request = new Request('http://localhost/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({
        // Missing required fields
      }),
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(400);
  });
});
