import { describe, it, expect, vi, Mock } from 'vitest';
import { GET } from './route';
import { getEM } from '@/lib/db';

vi.mock('@/lib/db');

describe('GET /api/health', () => {
  it('should return healthy status when database is reachable', async () => {
    const mockExecute = vi.fn().mockResolvedValue([]);
    const mockConnection = { execute: mockExecute };
    const mockEM = { getConnection: () => mockConnection };

    (getEM as Mock).mockResolvedValue(mockEM);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.status).toBe('healthy');
    expect(data.timestamp).toBeDefined();
    expect(mockExecute).toHaveBeenCalledWith('SELECT 1');
  });

  it('should return unhealthy status when database check fails', async () => {
    (getEM as Mock).mockRejectedValue(new Error('Database connection failed'));

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.status).toBe('unhealthy');
    expect(data.error).toBe('Database connection failed');
  });
});
