import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from './route';
import { headers } from 'next/headers';
import { isEmailConfigured } from '@/lib/email';

vi.mock('next/headers');
vi.mock('@/lib/email', () => ({
  isEmailConfigured: vi.fn(),
}));

describe('GET /api/admin/smtp/status', () => {
  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  it('should return 200 and SMTP status when configured', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });
    (isEmailConfigured as ReturnType<typeof vi.fn>).mockReturnValue(true);

    // Set env vars for the test
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_USER = 'test@example.com';

    const request = new Request('http://localhost/api/admin/smtp/status');

    const response = await GET(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.configured).toBe(true);
    expect(data.data.host).toBe('smtp.test.com');
  });

  it('should return 200 and configured: false when SMTP not configured', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });
    (isEmailConfigured as ReturnType<typeof vi.fn>).mockReturnValue(false);

    const request = new Request('http://localhost/api/admin/smtp/status');

    const response = await GET(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.configured).toBe(false);
  });

  it('should return 401 when not admin', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'user-1';
      if (key === 'x-user-role') return 'user';
      return null;
    });

    const request = new Request('http://localhost/api/admin/smtp/status');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const request = new Request('http://localhost/api/admin/smtp/status');

    const response = await GET(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });
});
