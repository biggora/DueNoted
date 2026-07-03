import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { GET, PATCH, DELETE } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

describe('/api/documents/[id]', () => {
  const mockDeleteFlush = vi.fn();
  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
    nativeDelete: vi.fn(),
    remove: vi.fn(() => ({ flush: mockDeleteFlush })),
  };

  const mockDocument = {
    id: 'doc-1',
    name: 'Passport',
    user: 'user-1',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  describe('GET', () => {
    it('should return document if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue(mockDocument);

      const response = await GET(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'doc-1' }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.id).toBe('doc-1');
    });

    it('should return 404 if not found', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue(null);

      const response = await GET(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'non-existent' }),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH', () => {
    it('should update document if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      const docInstance = { ...mockDocument };
      mockEM.findOne.mockResolvedValue(docInstance);

      const request = new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated Passport' }),
      });

      const response = await PATCH(request, { params: Promise.resolve({ id: 'doc-1' }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.name).toBe('Updated Passport');
      expect(mockEM.flush).toHaveBeenCalled();
    });
  });

  describe('DELETE', () => {
    it('should delete document if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn().mockReturnValue('user-1'),
      });
      mockEM.findOne.mockResolvedValue(mockDocument);

      const response = await DELETE(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'doc-1' }),
      });

      expect(response.status).toBe(200);
      expect(mockEM.remove).toHaveBeenCalledWith(mockDocument);
      expect(mockDeleteFlush).toHaveBeenCalled();
    });
  });
});
