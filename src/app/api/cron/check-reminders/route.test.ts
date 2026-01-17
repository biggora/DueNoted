import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';
import { checkAndSendReminders } from '@/lib/reminder-checker';

vi.mock('@/lib/db');
vi.mock('@/lib/reminder-checker');

describe('POST /api/cron/check-reminders', () => {
  const mockEM = {};

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  it('should call checkAndSendReminders and return result', async () => {
    const mockResult = {
      checked: 10,
      sent: 2,
      emailsSent: 1,
      webhooksSent: 1,
      errors: [],
    };
    (checkAndSendReminders as Mock).mockResolvedValue(mockResult);

    const response = await POST(new Request('http://localhost'), { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.checked).toBe(10);
    expect(checkAndSendReminders).toHaveBeenCalledWith(mockEM);
  });
});
