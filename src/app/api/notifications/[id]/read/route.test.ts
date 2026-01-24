import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { PATCH } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');

describe('PATCH /api/notifications/[id]/read', () => {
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

  it('should return 200 and mark notification as read', async () => {
    mockHeaders.get.mockReturnValue('user-1');
    const mockNotification = {
      id: 'notif-1',
      message: 'Test notification',
      isRead: false,
      user: 'user-1',
      updatedAt: new Date(),
    };
    mockEM.findOne.mockResolvedValue(mockNotification);

    const request = new Request('http://localhost/api/notifications/notif-1/read', {
      method: 'PATCH',
    });
    const context = { params: Promise.resolve({ id: 'notif-1' }) };

    const response = await PATCH(request, context);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(mockNotification.isRead).toBe(true);
    expect(mockEM.persist).toHaveBeenCalledWith(mockNotification);
    expect(mockEM.flush).toHaveBeenCalled();
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const request = new Request('http://localhost/api/notifications/notif-1/read', {
      method: 'PATCH',
    });
    const context = { params: Promise.resolve({ id: 'notif-1' }) };

    const response = await PATCH(request, context);

    expect(response.status).toBe(401);
  });

  it('should return 404 when notification not found', async () => {
    mockHeaders.get.mockReturnValue('user-1');
    mockEM.findOne.mockResolvedValue(null);

    const request = new Request('http://localhost/api/notifications/nonexistent/read', {
      method: 'PATCH',
    });
    const context = { params: Promise.resolve({ id: 'nonexistent' }) };

    const response = await PATCH(request, context);

    expect(response.status).toBe(404);
  });
});
