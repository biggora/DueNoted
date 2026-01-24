import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useIntegrationsStore, AuthProvider } from './use-integrations-store';

vi.mock('@/lib/client-logger', () => ({
  clientLogger: {
    error: vi.fn(),
  },
}));

global.fetch = vi.fn();
const mockFetch = global.fetch as Mock;

describe('useIntegrationsStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useIntegrationsStore.setState({
      providers: [],
      isLoading: false,
      error: null,
    });
  });

  it('should have initial state', () => {
    const state = useIntegrationsStore.getState();
    expect(state.providers).toEqual([]);
    expect(state.isLoading).toBe(false);
  });

  it('should fetch providers successfully', async () => {
    const mockProviders = [{ id: '1', name: 'Google', slug: 'google' }] as AuthProvider[];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockProviders }),
    });

    await useIntegrationsStore.getState().fetchProviders();

    expect(useIntegrationsStore.getState().providers).toEqual(mockProviders);
    expect(useIntegrationsStore.getState().isLoading).toBe(false);
  });

  it('should create provider and refetch', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: [] }), // for refetch
    });

    const success = await useIntegrationsStore.getState().createProvider({ name: 'GitHub' });

    expect(success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/admin/integrations',
      expect.objectContaining({ method: 'POST' })
    );
    expect(mockFetch).toHaveBeenCalledTimes(2); // create + refetch
  });

  it('should update provider and refetch', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: [] }), // for refetch
    });

    const success = await useIntegrationsStore
      .getState()
      .updateProvider({ id: '1', name: 'GitHub Updated' });

    expect(success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/admin/integrations',
      expect.objectContaining({ method: 'PUT' })
    );
  });

  it('should delete provider and refetch', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: [] }), // for refetch
    });

    const success = await useIntegrationsStore.getState().deleteProvider('1');

    expect(success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/admin/integrations?id=1',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
