import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { PATCH, DELETE } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers', () => ({
  headers: vi.fn(),
}));

describe('/api/categories/[id]', () => {
  const mockDeleteFlush = vi.fn();
  const mockEM = {
    findOne: vi.fn(),
    flush: vi.fn(),
    remove: vi.fn(() => ({ flush: mockDeleteFlush })),
  };

  const mockCategory = {
    id: 'cat-1',
    name: 'Personal',
    isSystem: false,
    user: { id: 'user-1' },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
  });

  describe('PATCH', () => {
    it('should update category if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((key) => (key === 'x-user-id' ? 'user-1' : 'user')),
      });
      const catInstance = { ...mockCategory };
      mockEM.findOne.mockResolvedValue(catInstance);

      const request = new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Work' }),
      });

      const response = await PATCH(request, { params: Promise.resolve({ id: 'cat-1' }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data.name).toBe('Work');
    });

    it('should throw 403 when updating system category as non-admin', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((key) => (key === 'x-user-id' ? 'user-1' : 'user')),
      });
      mockEM.findOne.mockResolvedValue({ ...mockCategory, isSystem: true });

      const request = new Request('http://localhost', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Broken' }),
      });

      const response = await PATCH(request, { params: Promise.resolve({ id: 'cat-1' }) });
      expect(response.status).toBe(403);
    });
  });

  describe('DELETE', () => {
    it('should delete category if owner', async () => {
      (headers as Mock).mockResolvedValue({
        get: vi.fn((key) => (key === 'x-user-id' ? 'user-1' : 'user')),
      });
      mockEM.findOne.mockResolvedValue(mockCategory);

      const response = await DELETE(new Request('http://localhost'), {
        params: Promise.resolve({ id: 'cat-1' }),
      });
      expect(response.status).toBe(200);
      expect(mockEM.remove).toHaveBeenCalledWith(mockCategory);
      expect(mockDeleteFlush).toHaveBeenCalled();
    });
  });
});
