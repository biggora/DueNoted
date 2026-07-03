import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { POST } from './route';
import { getEM } from '@/lib/db';
import { processSubscriptions } from '@/lib/cron/subscriptions';
import { processDocuments } from '@/lib/cron/documents';
import { processReminders } from '@/lib/cron/reminders';

vi.mock('@/lib/db');
vi.mock('@/lib/cron/subscriptions');
vi.mock('@/lib/cron/documents');
vi.mock('@/lib/cron/reminders');

describe('POST /api/cron/check-reminders', () => {
  const mockForkedEM = {};
  const mockEM = { fork: vi.fn(() => mockForkedEM) };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  it('should call all process functions and return result', async () => {
    const mockSubscriptionsResult = { checked: 5, sent: 1, errors: 0, details: [] };
    const mockDocumentsResult = { checked: 3, sent: 1, errors: 0, details: [] };
    const mockRemindersResult = { checked: 10, sent: 2, errors: 0, details: [] };

    (processSubscriptions as Mock).mockResolvedValue(mockSubscriptionsResult);
    (processDocuments as Mock).mockResolvedValue(mockDocumentsResult);
    (processReminders as Mock).mockResolvedValue(mockRemindersResult);

    const request = new Request('http://localhost', {
      headers: { 'x-cron-secret': process.env.CRON_SECRET || '' },
    });
    const response = await POST(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.subscriptions).toEqual(mockSubscriptionsResult);
    expect(data.data.documents).toEqual(mockDocumentsResult);
    expect(data.data.reminders).toEqual(mockRemindersResult);
    expect(processSubscriptions).toHaveBeenCalledWith(mockForkedEM);
    expect(processDocuments).toHaveBeenCalledWith(mockForkedEM);
    expect(processReminders).toHaveBeenCalledWith(mockForkedEM);
  });

  it('should return 401 without valid auth', async () => {
    const request = new Request('http://localhost');
    const response = await POST(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.error).toBe('Unauthorized');
  });

  it('should return 401 with incorrect auth secret', async () => {
    const request = new Request('http://localhost', {
      headers: { 'x-cron-secret': 'wrong-secret' },
    });
    const response = await POST(request, { params: Promise.resolve({}) });
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.error).toBe('Unauthorized');
  });
});
