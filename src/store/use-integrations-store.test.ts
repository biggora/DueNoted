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

  it('should handle fetch providers failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, message: 'Fetch failed' }),
    });
    await useIntegrationsStore.getState().fetchProviders();
    expect(useIntegrationsStore.getState().error).toBe('Fetch failed');
  });

  it('should handle fetch providers exception', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Exception'));
    await useIntegrationsStore.getState().fetchProviders();
    expect(useIntegrationsStore.getState().error).toBe('Failed to load integrations');
  });

  it('should handle create provider failure', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false });
    const success = await useIntegrationsStore.getState().createProvider({});
    expect(success).toBe(false);
  });

  it('should handle update provider failure', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false });
    const success = await useIntegrationsStore.getState().updateProvider({});
    expect(success).toBe(false);
  });

  it('should handle delete provider failure', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false });
    const success = await useIntegrationsStore.getState().deleteProvider('1');
    expect(success).toBe(false);
  });

  it('should handle create provider exception', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Exception'));
    const success = await useIntegrationsStore.getState().createProvider({});
    expect(success).toBe(false);
  });
});
