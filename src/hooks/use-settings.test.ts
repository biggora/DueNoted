/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useSettings } from './use-settings';
import { useSettingsStore } from '@/store/use-settings-store';

// Mock useAuth hook
vi.mock('@/hooks/use-auth', () => ({
  useAuth: vi.fn(() => ({
    user: { id: '1', email: 'test@example.com', role: 'USER' },
  })),
}));

// Mock the store
vi.mock('@/store/use-settings-store', () => ({
  useSettingsStore: vi.fn((selector) => {
    const mockState = {
      reminderDefaults: { priority: 'medium', dueDays: 7 },
      documentTypes: [{ id: '1', name: 'Invoice', color: '#FF0000' }],
      isLoadingDefaults: false,
      isLoadingDocumentTypes: false,
      cronStatus: { isActive: true, lastRun: new Date() },
      adminSettings: { smtp: { host: 'smtp.example.com' } },
      isLoadingAdminSettings: false,
      fetchReminderDefaults: vi.fn(),
      fetchDocumentTypes: vi.fn(),
      addDocumentType: vi.fn(),
      deleteDocumentType: vi.fn(),
      updateReminderDefaults: vi.fn(),
      importData: vi.fn(),
      updateSmtpConfig: vi.fn(),
      testSmtpConfig: vi.fn(),
      updateWebhookConfig: vi.fn(),
      testWebhookConfig: vi.fn(),
      updateIntegration: vi.fn(),
      checkCronStatus: vi.fn(),
      fetchAdminSettings: vi.fn(),
    };

    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('useSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return reminder defaults from store', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.reminderDefaults).toEqual({
      priority: 'medium',
      dueDays: 7,
    });
  });

  it('should return document types from store', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.documentTypes).toEqual([{ id: '1', name: 'Invoice', color: '#FF0000' }]);
  });

  it('should return loading states', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.isLoadingDefaults).toBe(false);
    expect(result.current.isLoadingDocumentTypes).toBe(false);
    expect(result.current.isLoadingAdminSettings).toBe(false);
  });

  it('should return cron status', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.cronStatus).toEqual({
      isActive: true,
      lastRun: expect.any(Date),
    });
  });

  it('should return admin settings', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.adminSettings).toEqual({
      smtp: { host: 'smtp.example.com' },
    });
  });

  it('should provide fetchReminderDefaults function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.fetchReminderDefaults).toBeDefined();
    expect(typeof result.current.fetchReminderDefaults).toBe('function');
  });

  it('should provide fetchDocumentTypes function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.fetchDocumentTypes).toBeDefined();
    expect(typeof result.current.fetchDocumentTypes).toBe('function');
  });

  it('should provide addDocumentType function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.addDocumentType).toBeDefined();
    expect(typeof result.current.addDocumentType).toBe('function');
  });

  it('should provide deleteDocumentType function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.deleteDocumentType).toBeDefined();
    expect(typeof result.current.deleteDocumentType).toBe('function');
  });

  it('should provide updateReminderDefaults function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.updateReminderDefaults).toBeDefined();
    expect(typeof result.current.updateReminderDefaults).toBe('function');
  });

  it('should provide importData function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.importData).toBeDefined();
    expect(typeof result.current.importData).toBe('function');
  });

  it('should provide updateSmtpConfig function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.updateSmtpConfig).toBeDefined();
    expect(typeof result.current.updateSmtpConfig).toBe('function');
  });

  it('should provide testSmtpConfig function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.testSmtpConfig).toBeDefined();
    expect(typeof result.current.testSmtpConfig).toBe('function');
  });

  it('should provide updateWebhookConfig function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.updateWebhookConfig).toBeDefined();
    expect(typeof result.current.updateWebhookConfig).toBe('function');
  });

  it('should provide testWebhookConfig function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.testWebhookConfig).toBeDefined();
    expect(typeof result.current.testWebhookConfig).toBe('function');
  });

  it('should provide updateIntegration function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.updateIntegration).toBeDefined();
    expect(typeof result.current.updateIntegration).toBe('function');
  });

  it('should provide checkCronStatus function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.checkCronStatus).toBeDefined();
    expect(typeof result.current.checkCronStatus).toBe('function');
  });

  it('should provide fetchAdminSettings function', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current.fetchAdminSettings).toBeDefined();
    expect(typeof result.current.fetchAdminSettings).toBe('function');
  });

  it('should pass user to fetchReminderDefaults when calling fetchDefaults', () => {
    const mockFetchReminderDefaults = vi.fn();
    const mockUser = { id: '1', email: 'test@example.com', role: 'USER' };

    (
      useSettingsStore as unknown as { mockImplementation: (cb: (selector: any) => any) => void }
    ).mockImplementation((selector: any) => {
      if (typeof selector === 'function') {
        return selector({
          reminderDefaults: {},
          documentTypes: [],
          isLoadingDefaults: false,
          isLoadingDocumentTypes: false,
          cronStatus: null,
          adminSettings: null,
          isLoadingAdminSettings: false,
          fetchReminderDefaults: mockFetchReminderDefaults,
          fetchDocumentTypes: vi.fn(),
          addDocumentType: vi.fn(),
          deleteDocumentType: vi.fn(),
          updateReminderDefaults: vi.fn(),
          importData: vi.fn(),
          updateSmtpConfig: vi.fn(),
          testSmtpConfig: vi.fn(),
          updateWebhookConfig: vi.fn(),
          testWebhookConfig: vi.fn(),
          updateIntegration: vi.fn(),
          checkCronStatus: vi.fn(),
          fetchAdminSettings: vi.fn(),
        });
      }
    });

    // The useAuth hook is already mocked at the top of the file to return a user
    // We don't need to modify it since the hook uses it internally

    const { result } = renderHook(() => useSettings());
    result.current.fetchReminderDefaults();

    // The fetchReminderDefaults should have been called with the user from useAuth
    expect(mockFetchReminderDefaults).toHaveBeenCalledWith(mockUser);
  });
});
