import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { PATCH } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');

describe('PATCH /api/settings/[key]', () => {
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

  it('should return 200 on successful setting update', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });

    const mockSetting = {
      key: 'test-setting',
      value: 'old-value',
      description: 'Test setting',
      updatedAt: new Date(),
    };
    mockEM.findOne.mockResolvedValue(mockSetting);

    const request = new Request('http://localhost/api/settings/test-setting', {
      method: 'PATCH',
      body: JSON.stringify({ value: 'new-value' }),
    });
    const context = { params: Promise.resolve({ key: 'test-setting' }) };

    const response = await PATCH(request, context);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(mockSetting.value).toBe('new-value');
    expect(mockEM.persist).toHaveBeenCalled();
    expect(mockEM.flush).toHaveBeenCalled();
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const request = new Request('http://localhost/api/settings/test-setting', {
      method: 'PATCH',
      body: JSON.stringify({ value: 'new-value' }),
    });
    const context = { params: Promise.resolve({ key: 'test-setting' }) };

    const response = await PATCH(request, context);

    expect(response.status).toBe(401);
  });

  it('should return 401 when user is not admin', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'user-1';
      if (key === 'x-user-role') return 'user';
      return null;
    });

    const request = new Request('http://localhost/api/settings/test-setting', {
      method: 'PATCH',
      body: JSON.stringify({ value: 'new-value' }),
    });
    const context = { params: Promise.resolve({ key: 'test-setting' }) };

    const response = await PATCH(request, context);

    expect(response.status).toBe(401);
  });

  it('should return 404 when setting not found', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });
    mockEM.findOne.mockResolvedValue(null);

    const request = new Request('http://localhost/api/settings/nonexistent', {
      method: 'PATCH',
      body: JSON.stringify({ value: 'new-value' }),
    });
    const context = { params: Promise.resolve({ key: 'nonexistent' }) };

    const response = await PATCH(request, context);

    expect(response.status).toBe(404);
  });
});
