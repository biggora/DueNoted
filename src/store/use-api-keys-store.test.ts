import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useApiKeysStore, ApiKey } from './use-api-keys-store';

vi.mock('@/lib/client-logger', () => ({
  clientLogger: {
    error: vi.fn(),
  },
}));

global.fetch = vi.fn();
const mockFetch = global.fetch as Mock;

describe('useApiKeysStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useApiKeysStore.setState({
      keys: [],
      isLoading: false,
      error: null,
    });
  });

  it('should have initial state', () => {
    const state = useApiKeysStore.getState();
    expect(state.keys).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('should fetch keys successfully', async () => {
    const mockKeys = [{ id: '1', name: 'Test Key' }] as ApiKey[];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockKeys }),
    });

    await useApiKeysStore.getState().fetchKeys();

    expect(useApiKeysStore.getState().keys).toEqual(mockKeys);
    expect(useApiKeysStore.getState().isLoading).toBe(false);
  });

  it('should handle fetch keys failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, message: 'Fetch failed' }),
    });

    await useApiKeysStore.getState().fetchKeys();

    expect(useApiKeysStore.getState().error).toBe('Fetch failed');
  });

  it('should create key successfully', async () => {
    const newKey = { id: '2', name: 'New Key' } as ApiKey;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: newKey, key: 'full-key-string' }),
    });

    const result = await useApiKeysStore.getState().createKey('New Key', 'read-only');

    expect(result.success).toBe(true);
    expect(result.data).toEqual(newKey);
    expect(result.key).toBe('full-key-string');
    expect(useApiKeysStore.getState().keys).toContainEqual(newKey);
  });

  it('should delete key successfully', async () => {
    const initialKeys = [{ id: '1', name: 'Key 1' }] as ApiKey[];
    useApiKeysStore.setState({ keys: initialKeys });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useApiKeysStore.getState().deleteKey('1');

    expect(success).toBe(true);
    expect(useApiKeysStore.getState().keys.length).toBe(0);
  });

  it('should handle fetch keys error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fetch failed'));
    await useApiKeysStore.getState().fetchKeys();
    expect(useApiKeysStore.getState().error).toBe('Failed to load API keys');
  });

  it('should handle create key failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, message: 'Server error' }),
    });
    const result = await useApiKeysStore.getState().createKey('Name', 'Perm');
    expect(result.success).toBe(false);
    expect(result.message).toBe('Server error');
  });

  it('should handle create key exception', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Exception'));
    const result = await useApiKeysStore.getState().createKey('Name', 'Perm');
    expect(result.success).toBe(false);
    expect(result.message).toBe('Failed to create API key');
  });

  it('should handle delete key failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false }),
    });
    const success = await useApiKeysStore.getState().deleteKey('1');
    expect(success).toBe(false);
  });

  it('should handle delete key exception', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Exception'));
    const success = await useApiKeysStore.getState().deleteKey('1');
    expect(success).toBe(false);
  });
});
