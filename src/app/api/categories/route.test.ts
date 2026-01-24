import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

describe('/api/categories', () => {
  const mockEM = {
    find: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
    count: vi.fn().mockResolvedValue(0),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  describe('GET', () => {
    it('should return system and user categories', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.find.mockResolvedValue([{ id: 'cat-1', name: 'System Cat', isSystem: true }]);

      const response = await GET(new Request('http://localhost'), { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(1);
      expect(mockEM.find).toHaveBeenCalled();
    });
  });

  describe('POST', () => {
    it('should create a new category', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.create.mockImplementation((entity, data) => ({ id: 'new-id', ...data }));

      const request = new Request('http://localhost', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Personal',
          color: '#ff0000',
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.data.name).toBe('Personal');
    });
  });
});
