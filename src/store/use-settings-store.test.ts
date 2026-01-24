import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useSettingsStore } from './use-settings-store';

vi.mock('@/lib/client-logger', () => ({
  clientLogger: {
    error: vi.fn(),
  },
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

global.fetch = vi.fn();

describe('useSettingsStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSettingsStore.setState({
      reminderDefaults: null,
      documentTypes: [],
      isLoadingDefaults: false,
      isLoadingDocumentTypes: false,
      cronStatus: null,
      adminSettings: null,
      isLoadingAdminSettings: false,
    });
  });

  it('should have initial state', () => {
    const state = useSettingsStore.getState();
    expect(state.reminderDefaults).toBeNull();
    expect(state.documentTypes).toEqual([]);
  });

  it('should fetch document types successfully', async () => {
    const mockTypes = [{ id: '1', name: 'ID Card' }];
    (
      global.fetch as unknown as {
        mockResolvedValueOnce: (value: { ok: boolean; json: () => Promise<unknown> }) => void;
      }
    ).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockTypes }),
    });

    await useSettingsStore.getState().fetchDocumentTypes();

    expect(useSettingsStore.getState().documentTypes).toEqual(mockTypes);
    expect(useSettingsStore.getState().isLoadingDocumentTypes).toBe(false);
  });

  it('should check cron status correctly', async () => {
    const now = new Date();
    (
      global.fetch as unknown as {
        mockResolvedValueOnce: (value: { ok: boolean; json: () => Promise<unknown> }) => void;
      }
    ).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { lastRun: now.toISOString() } }),
    });

    await useSettingsStore.getState().checkCronStatus();

    expect(useSettingsStore.getState().cronStatus?.status).toBe('active');
    expect(useSettingsStore.getState().cronStatus?.lastRun).toBe(now.toISOString());
  });

  it('should handle missing cron status lastRun', async () => {
    (
      global.fetch as unknown as {
        mockResolvedValueOnce: (value: { ok: boolean; json: () => Promise<unknown> }) => void;
      }
    ).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { lastRun: null } }),
    });

    await useSettingsStore.getState().checkCronStatus();

    expect(useSettingsStore.getState().cronStatus?.status).toBe('error');
  });

  it('should fetch admin settings successfully', async () => {
    const mockAdminSettings = { smtp: { host: 'localhost' }, webhook: {}, reminderDefaults: {} };
    (
      global.fetch as unknown as {
        mockResolvedValueOnce: (value: { ok: boolean; json: () => Promise<unknown> }) => void;
      }
    ).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockAdminSettings }),
    });

    await useSettingsStore.getState().fetchAdminSettings();

    expect(useSettingsStore.getState().adminSettings).toEqual(mockAdminSettings);
  });
});
