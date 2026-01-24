import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, POST } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');

describe('/api/document-types', () => {
  const mockEM = {
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    getReference: vi.fn(),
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

  describe('GET /api/document-types', () => {
    it('should return 200 and document types', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      const mockTypes = [
        { id: '1', name: 'Passport', isSystem: true },
        { id: '2', name: 'Custom Type', isSystem: false },
      ];
      mockEM.find.mockResolvedValue(mockTypes);

      const request = new Request('http://localhost/api/document-types');

      const response = await GET(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toEqual(mockTypes);
    });

    it('should return 401 when not authenticated', async () => {
      mockHeaders.get.mockReturnValue(null);

      const request = new Request('http://localhost/api/document-types');

      const response = await GET(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/document-types', () => {
    it('should return 200 on successful creation', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      mockEM.findOne.mockResolvedValue(null);
      const newType = { id: 'new-1', name: 'New Type', isSystem: false };
      mockEM.create.mockReturnValue(newType);
      mockEM.getReference.mockReturnValue({ id: 'user-1' });

      const request = new Request('http://localhost/api/document-types', {
        method: 'POST',
        body: JSON.stringify({ name: 'New Type' }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.name).toBe('New Type');
      expect(mockEM.persist).toHaveBeenCalled();
      expect(mockEM.flush).toHaveBeenCalled();
    });

    it('should return 401 when not authenticated', async () => {
      mockHeaders.get.mockReturnValue(null);

      const request = new Request('http://localhost/api/document-types', {
        method: 'POST',
        body: JSON.stringify({ name: 'New Type' }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(401);
    });

    it('should return 400 when name is missing', async () => {
      mockHeaders.get.mockReturnValue('user-1');

      const request = new Request('http://localhost/api/document-types', {
        method: 'POST',
        body: JSON.stringify({}),
      });

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(400);
    });

    it('should return 400 when document type already exists', async () => {
      mockHeaders.get.mockReturnValue('user-1');
      mockEM.findOne.mockResolvedValue({ id: 'existing', name: 'Existing Type' });

      const request = new Request('http://localhost/api/document-types', {
        method: 'POST',
        body: JSON.stringify({ name: 'Existing Type' }),
      });

      const response = await POST(request, { params: Promise.resolve({}) });

      expect(response.status).toBe(400);
    });
  });
});
