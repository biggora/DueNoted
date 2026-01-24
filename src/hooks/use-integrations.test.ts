/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useIntegrations } from './use-integrations';
import { useIntegrationsStore } from '@/store/use-integrations-store';

// Mock the store
vi.mock('@/store/use-integrations-store', () => ({
  useIntegrationsStore: vi.fn((selector) => {
    const mockState = {
      providers: [{ id: '1', name: 'Google', type: 'oauth', isActive: true }],
      isLoading: false,
      error: null,
      fetchProviders: vi.fn(),
      createProvider: vi.fn(),
      updateProvider: vi.fn(),
      deleteProvider: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useIntegrations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return providers from store', () => {
    const { result } = renderHook(() => useIntegrations());

    expect(result.current.providers).toEqual([
      { id: '1', name: 'Google', type: 'oauth', isActive: true },
    ]);
  });

  it('should return loading state', () => {
    const { result } = renderHook(() => useIntegrations());

    expect(result.current.isLoading).toBe(false);
  });

  it('should return error state', () => {
    const { result } = renderHook(() => useIntegrations());

    expect(result.current.error).toBeNull();
  });

  it('should provide fetchProviders function', () => {
    const { result } = renderHook(() => useIntegrations());

    expect(result.current.fetchProviders).toBeDefined();
    expect(typeof result.current.fetchProviders).toBe('function');
  });

  it('should provide createProvider function', () => {
    const { result } = renderHook(() => useIntegrations());

    expect(result.current.createProvider).toBeDefined();
    expect(typeof result.current.createProvider).toBe('function');
  });

  it('should provide updateProvider function', () => {
    const { result } = renderHook(() => useIntegrations());

    expect(result.current.updateProvider).toBeDefined();
    expect(typeof result.current.updateProvider).toBe('function');
  });

  it('should provide deleteProvider function', () => {
    const { result } = renderHook(() => useIntegrations());

    expect(result.current.deleteProvider).toBeDefined();
    expect(typeof result.current.deleteProvider).toBe('function');
  });

  it('should call fetchProviders when invoked', () => {
    const mockFetchProviders = vi.fn();
    (
      useIntegrationsStore as unknown as {
        mockImplementation: (cb: (selector: any) => any) => void;
      }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          providers: [],
          isLoading: false,
          error: null,
          fetchProviders: mockFetchProviders,
          createProvider: vi.fn(),
          updateProvider: vi.fn(),
          deleteProvider: vi.fn(),
        });
      }
    });

    const { result } = renderHook(() => useIntegrations());
    result.current.fetchProviders();

    expect(mockFetchProviders).toHaveBeenCalled();
  });
});
