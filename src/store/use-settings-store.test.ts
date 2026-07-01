import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { useSettingsStore, ReminderDefaults } from './use-settings-store';
import { User } from '@/types';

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
const mockFetch = global.fetch as Mock;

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

  it('should add document type successfully', async () => {
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { id: 'new', name: 'New Type' } }),
    });

    const success = await useSettingsStore.getState().addDocumentType('New Type');

    expect(success).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/document-types',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('should delete document type successfully', async () => {
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useSettingsStore.getState().deleteDocumentType('1');

    expect(success).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/document-types/1',
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('should update reminder defaults successfully', async () => {
    const mockDefaults = {
      subscription: { leadTime: 7, repeat: 'daily' },
      document: { leadTime: '30', repeat: 'weekly' },
    };
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockDefaults }),
    });

    await useSettingsStore.getState().updateReminderDefaults(mockDefaults as ReminderDefaults);

    expect(useSettingsStore.getState().reminderDefaults).toEqual(mockDefaults);
  });

  it('should update SMTP config successfully', async () => {
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useSettingsStore.getState().updateSmtpConfig({ host: 'new-host' });

    expect(success).toBe(true);
  });

  it('should update Apprise config successfully', async () => {
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const success = await useSettingsStore
      .getState()
      .updateAppriseConfig({ url: 'http://apprise' });

    expect(success).toBe(true);
  });

  it('should fetch reminder defaults with user object', async () => {
    const mockUser = {
      defaultSubscriptionReminder: { leadTime: 5, repeat: 'daily' },
      defaultDocumentReminder: { leadTime: '1m', repeat: 'monthly' },
    };

    // Need to mock admin settings fetch too as it is called after
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { reminderDefaults: {} } }),
    });

    await useSettingsStore.getState().fetchReminderDefaults(mockUser as unknown as User);

    expect(useSettingsStore.getState().reminderDefaults?.subscription.leadTime).toBe(5);
  });

  it('should handle import data successfully', async () => {
    const formData = new FormData();
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, message: 'Imported' }),
    });

    const result = await useSettingsStore.getState().importData(formData);
    expect(result.success).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith('/api/import', {
      method: 'POST',
      body: formData,
    });
  });

  it('should handle import data failure', async () => {
    (global.fetch as Mock).mockRejectedValueOnce(new Error('Failed'));
    const result = await useSettingsStore.getState().importData(new FormData());
    expect(result.success).toBe(false);
  });

  it('should test SMTP config successfully', async () => {
    (global.fetch as Mock).mockResolvedValueOnce({ ok: true });
    const success = await useSettingsStore.getState().testSmtpConfig('test@example.com');
    expect(success).toBe(true);
  });

  it('should test webhook config successfully', async () => {
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { success: true, statusCode: 200 } }),
    });
    const result = await useSettingsStore.getState().testWebhookConfig();
    expect(result.success).toBe(true);
    expect(result.statusCode).toBe(200);
  });

  it('should test apprise config successfully', async () => {
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { success: true, statusCode: 200 } }),
    });
    const result = await useSettingsStore.getState().testAppriseConfig();
    expect(result.success).toBe(true);
  });

  it('should update integration successfully', async () => {
    (global.fetch as Mock).mockResolvedValueOnce({ ok: true });
    const success = await useSettingsStore.getState().updateIntegration('slack', {});
    expect(success).toBe(true);
  });

  it('should handle cron status warning branch', async () => {
    const warningTime = new Date(Date.now() - 30 * 60 * 1000); // 30 mins ago
    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { lastRun: warningTime.toISOString() } }),
    });

    await useSettingsStore.getState().checkCronStatus();
    expect(useSettingsStore.getState().cronStatus?.status).toBe('warning');
  });

  it('should handle check cron status exception', async () => {
    (global.fetch as Mock).mockRejectedValueOnce(new Error('Fail'));
    await useSettingsStore.getState().checkCronStatus();
    expect(useSettingsStore.getState().cronStatus?.status).toBe('error');
  });

  it('should handle fetch admin settings failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fail'));
    await useSettingsStore.getState().fetchAdminSettings();
    expect(useSettingsStore.getState().isLoadingAdminSettings).toBe(false);
  });

  it('should handle fetch reminder defaults failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Fail'));
    await useSettingsStore.getState().fetchReminderDefaults();
    expect(useSettingsStore.getState().reminderDefaults?.subscription.leadTime).toBe(3); // Default on fail
  });

  it('should handle test webhook failure response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, message: 'Server error' }),
    });
    const result = await useSettingsStore.getState().testWebhookConfig();
    expect(result.success).toBe(false);
    expect(result.error).toBe('Server error');
  });

  it('should handle test apprise failure response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: false, message: 'Server error' }),
    });
    const result = await useSettingsStore.getState().testAppriseConfig();
    expect(result.success).toBe(false);
  });
});
