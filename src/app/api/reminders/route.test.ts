import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

describe('/api/reminders', () => {
  const mockEM = {
    findAndCount: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  describe('GET', () => {
    it('should return reminders', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findAndCount.mockResolvedValue([[{ id: 'rem-1', title: 'Test Reminder' }], 1]);

      const response = await GET(new Request('http://localhost/api/reminders'), {
        params: Promise.resolve({}),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data).toHaveLength(1);
    });
  });

  describe('POST', () => {
    it('should create reminder', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.create.mockImplementation((entity, data) => ({ id: 'new-rem', ...data }));

      const request = new Request('http://localhost/api/reminders', {
        method: 'POST',
        body: JSON.stringify({ title: 'New Reminder', dueDate: new Date().toISOString() }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.data.title).toBe('New Reminder');
    });
  });
});
