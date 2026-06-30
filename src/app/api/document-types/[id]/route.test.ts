import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { DELETE } from './route';
import { getEM } from '@/lib/db';
import { headers } from 'next/headers';

vi.mock('@/lib/db');
vi.mock('next/headers');

describe('DELETE /api/document-types/[id]', () => {
  const mockFlush = vi.fn();
  const mockEM = {
    findOne: vi.fn(),
    remove: vi.fn(() => ({ flush: mockFlush })),
  };

  const mockHeaders = {
    get: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (getEM as Mock).mockResolvedValue(mockEM);
    (headers as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockHeaders);
  });

  it('should return 200 on successful delete', async () => {
    mockHeaders.get.mockReturnValue('user-1');
    const mockDocType = {
      id: 'type-1',
      name: 'Custom Type',
      isSystem: false,
      user: 'user-1',
    };
    mockEM.findOne.mockResolvedValue(mockDocType);

    const request = new Request('http://localhost/api/document-types/type-1', {
      method: 'DELETE',
    });
    const context = { params: Promise.resolve({ id: 'type-1' }) };

    const response = await DELETE(request, context);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('Document type deleted');
    expect(mockEM.remove).toHaveBeenCalledWith(mockDocType);
    expect(mockFlush).toHaveBeenCalled();
  });

  it('should return 401 when not authenticated', async () => {
    mockHeaders.get.mockReturnValue(null);

    const request = new Request('http://localhost/api/document-types/type-1', {
      method: 'DELETE',
    });
    const context = { params: Promise.resolve({ id: 'type-1' }) };

    const response = await DELETE(request, context);

    expect(response.status).toBe(401);
  });

  it('should return 400 when trying to delete system document type', async () => {
    mockHeaders.get.mockReturnValue('user-1');
    // First call for user's doc type returns null
    // Second call for system type returns the system type
    mockEM.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'type-1', name: 'System Type', isSystem: true });

    const request = new Request('http://localhost/api/document-types/type-1', {
      method: 'DELETE',
    });
    const context = { params: Promise.resolve({ id: 'type-1' }) };

    const response = await DELETE(request, context);

    expect(response.status).toBe(400);
  });

  it('should return 404 when document type not found', async () => {
    mockHeaders.get.mockReturnValue('user-1');
    mockEM.findOne.mockResolvedValue(null);

    const request = new Request('http://localhost/api/document-types/nonexistent', {
      method: 'DELETE',
    });
    const context = { params: Promise.resolve({ id: 'nonexistent' }) };

    const response = await DELETE(request, context);

    expect(response.status).toBe(404);
  });
});
