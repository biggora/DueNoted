import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { headers } from 'next/headers';
import { isEmailConfigured, sendEmail } from '@/lib/email';

vi.mock('next/headers');
vi.mock('@/lib/email', () => ({
  isEmailConfigured: vi.fn(),
  sendEmail: vi.fn(),
}));

describe('POST /api/admin/smtp/test', () => {
  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  it('should return 200 on successful test email', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });
    (isEmailConfigured as ReturnType<typeof vi.fn>).mockReturnValue(true);
    (sendEmail as ReturnType<typeof vi.fn>).mockResolvedValue(true);

    const request = new Request('http://localhost/api/admin/smtp/test', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com' }),
    });

    const response = await POST(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('Test email sent successfully');
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'test@example.com',
      })
    );
  });

  it('should return 401 when not admin', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'user-1';
      if (key === 'x-user-role') return 'user';
      return null;
    });

    const request = new Request('http://localhost/api/admin/smtp/test', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com' }),
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(401);
  });

  it('should return 400 when SMTP not configured', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });
    (isEmailConfigured as ReturnType<typeof vi.fn>).mockReturnValue(false);

    const request = new Request('http://localhost/api/admin/smtp/test', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com' }),
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(400);
  });

  it('should return 400 for invalid email format', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });
    (isEmailConfigured as ReturnType<typeof vi.fn>).mockReturnValue(true);

    const request = new Request('http://localhost/api/admin/smtp/test', {
      method: 'POST',
      body: JSON.stringify({ email: 'invalid-email' }),
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(400);
  });

  it('should return 400 when email sending fails', async () => {
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === 'x-user-id') return 'admin-1';
      if (key === 'x-user-role') return 'admin';
      return null;
    });
    (isEmailConfigured as ReturnType<typeof vi.fn>).mockReturnValue(true);
    (sendEmail as ReturnType<typeof vi.fn>).mockResolvedValue(false);

    const request = new Request('http://localhost/api/admin/smtp/test', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com' }),
    });

    const response = await POST(request, { params: Promise.resolve({}) });

    expect(response.status).toBe(400);
  });
});
