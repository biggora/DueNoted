import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

describe('/api/documents', () => {
  const mockEM = {
    findAndCount: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    persist: vi.fn(() => mockEM),
    flush: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  describe('GET', () => {
    it('should return list of documents', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findAndCount.mockResolvedValue([[{ id: 'doc-1', name: 'Passport' }], 1]);

      const request = new Request('http://localhost/api/documents');
      const response = await GET(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(1);
    });
  });

  describe('POST', () => {
    it('should create a new document', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue({ id: 'user-1' });
      mockEM.create.mockImplementation((entity, data) => ({ id: 'new-id', ...data }));

      const request = new Request('http://localhost/api/documents', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Passport',
          type: 'passport',
          expiryDate: new Date('2030-01-01').toISOString(),
        }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.name).toBe('Passport');
      expect(mockEM.persist).toHaveBeenCalled();
      expect(mockEM.flush).toHaveBeenCalled();
    });
  });
});
