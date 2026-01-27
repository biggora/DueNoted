import { create } from 'zustand';
import { DocumentType, User } from '@/types';
import { clientLogger } from '@/lib/client-logger';
import { toast } from 'sonner';

export interface ReminderDefaults {
  subscription: {
    leadTime: number;
    repeat: string;
  };
  document: {
    leadTime: string;
    repeat: string;
  };
}

interface SettingsState {
  reminderDefaults: ReminderDefaults | null;
  documentTypes: DocumentType[];
  isLoadingDefaults: boolean;
  isLoadingDocumentTypes: boolean;
  cronStatus: { lastRun: string | null; status: 'active' | 'warning' | 'error' } | null;
  adminSettings: {
    smtp: Record<string, unknown>;
    webhook: Record<string, unknown>;
    apprise: Record<string, unknown>;
    reminderDefaults: ReminderDefaults;
  } | null;
  isLoadingAdminSettings: boolean;
}

interface SettingsActions {
  fetchReminderDefaults: (user?: User) => Promise<void>;
  fetchDocumentTypes: () => Promise<void>;
  addDocumentType: (name: string) => Promise<boolean>;
  deleteDocumentType: (id: string) => Promise<boolean>;
  updateReminderDefaults: (defaults: ReminderDefaults) => Promise<boolean>;
  importData: (formData: FormData) => Promise<{ success: boolean; message?: string }>;
  updateSmtpConfig: (config: Record<string, unknown>) => Promise<boolean>;
  testSmtpConfig: (email: string) => Promise<boolean>;
  updateWebhookConfig: (config: Record<string, unknown>) => Promise<boolean>;
  testWebhookConfig: () => Promise<{ success: boolean; statusCode?: number; error?: string }>;
  updateAppriseConfig: (config: Record<string, unknown>) => Promise<boolean>;
  testAppriseConfig: () => Promise<{ success: boolean; statusCode?: number; error?: string }>;
  updateIntegration: (provider: string, config: Record<string, unknown>) => Promise<boolean>;
  checkCronStatus: () => Promise<void>;
  fetchAdminSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState & SettingsActions>((set, get) => ({
  reminderDefaults: null,
  documentTypes: [],
  isLoadingDefaults: false,
  isLoadingDocumentTypes: false,
  cronStatus: null,
  adminSettings: null,
  isLoadingAdminSettings: false,

  fetchReminderDefaults: async (user) => {
    set({ isLoadingDefaults: true });
    try {
      let userDefaults = null;
      if (user) {
        userDefaults = {
          subscription: user.defaultSubscriptionReminder,
          document: user.defaultDocumentReminder,
        };
      } else {
        const meRes = await fetch('/api/auth/me');
        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData.success && meData.data) {
            userDefaults = {
              subscription: meData.data.defaultSubscriptionReminder,
              document: meData.data.defaultDocumentReminder,
            };
          }
        }
      }

      const adminRes = await fetch('/api/admin/settings');
      let adminDefaults = null;
      if (adminRes.ok) {
        const adminData = await adminRes.json();
        if (adminData.success && adminData.data?.reminderDefaults) {
          adminDefaults = adminData.data.reminderDefaults;
        }
      }

      const mergedDefaults: ReminderDefaults = {
        subscription: userDefaults?.subscription ||
          adminDefaults?.subscription || { leadTime: 3, repeat: 'once_daily' },
        document: userDefaults?.document ||
          adminDefaults?.document || { leadTime: '3m', repeat: 'weekly' },
      };

      set({ reminderDefaults: mergedDefaults });
    } catch (err) {
      clientLogger.error('Failed to fetch reminder defaults', { context: 'useSettingsStore', err });
      set({
        reminderDefaults: {
          subscription: { leadTime: 3, repeat: 'once_daily' },
          document: { leadTime: '3m', repeat: 'weekly' },
        },
      });
    } finally {
      set({ isLoadingDefaults: false });
    }
  },

  fetchDocumentTypes: async () => {
    set({ isLoadingDocumentTypes: true });
    try {
      const response = await fetch('/api/document-types');
      const data = await response.json();
      if (data.success) {
        set({ documentTypes: data.data });
      }
    } catch (err) {
      clientLogger.error('Failed to fetch document types', { context: 'useSettingsStore', err });
    } finally {
      set({ isLoadingDocumentTypes: false });
    }
  },

  addDocumentType: async (name) => {
    try {
      const response = await fetch('/api/document-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (data.success) {
        await get().fetchDocumentTypes();
        return true;
      } else {
        toast.error(data.message || 'Failed to add document type');
        return false;
      }
    } catch (err) {
      clientLogger.error('Failed to add document type', { context: 'useSettingsStore', err });
      return false;
    }
  },

  deleteDocumentType: async (id: string) => {
    try {
      const response = await fetch(`/api/document-types/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        await get().fetchDocumentTypes();
        return true;
      } else {
        toast.error(data.message || 'Failed to delete document type');
        return false;
      }
    } catch (err) {
      clientLogger.error('Failed to delete document type', { context: 'useSettingsStore', err });
      return false;
    }
  },

  updateReminderDefaults: async (defaults: ReminderDefaults) => {
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reminderDefaults: defaults }),
      });
      const data = await response.json();
      if (data.success) {
        set({ reminderDefaults: defaults });
        return true;
      } else {
        toast.error(data.message || 'Failed to update reminder defaults');
        return false;
      }
    } catch (err) {
      clientLogger.error('Failed to update reminder defaults', {
        context: 'useSettingsStore',
        err,
      });
      return false;
    }
  },

  importData: async (formData: FormData) => {
    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      return {
        success: data.success,
        message: data.message,
      };
    } catch (err) {
      clientLogger.error('Failed to import data', { context: 'useSettingsStore', err });
      return { success: false, message: 'Failed to import data' };
    }
  },

  updateSmtpConfig: async (config: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ smtp: config }),
      });
      return res.ok;
    } catch (err) {
      clientLogger.error('Failed to update SMTP config', { context: 'useSettingsStore', err });
      return false;
    }
  },

  testSmtpConfig: async (email: string) => {
    try {
      const res = await fetch('/api/admin/smtp/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      return res.ok;
    } catch (err) {
      clientLogger.error('Failed to test SMTP config', { context: 'useSettingsStore', err });
      return false;
    }
  },

  updateWebhookConfig: async (config: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhook: config }),
      });
      return res.ok;
    } catch (err) {
      clientLogger.error('Failed to update webhook config', { context: 'useSettingsStore', err });
      return false;
    }
  },

  testWebhookConfig: async () => {
    try {
      const res = await fetch('/api/admin/webhook/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success && data.data) {
        return {
          success: data.data.success,
          statusCode: data.data.statusCode,
          error: data.data.error,
        };
      }
      return { success: false, error: data.message || 'Failed to send test webhook' };
    } catch (err) {
      clientLogger.error('Failed to test webhook config', { context: 'useSettingsStore', err });
      return { success: false, error: 'Failed to send test webhook' };
    }
  },

  updateAppriseConfig: async (config: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apprise: config }),
      });
      return res.ok;
    } catch (err) {
      clientLogger.error('Failed to update apprise config', { context: 'useSettingsStore', err });
      return false;
    }
  },

  testAppriseConfig: async () => {
    try {
      const res = await fetch('/api/admin/apprise/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success && data.data) {
        return {
          success: data.data.success,
          statusCode: data.data.statusCode,
          error: data.data.error,
        };
      }
      return { success: false, error: data.message || 'Failed to send test apprise notification' };
    } catch (err) {
      clientLogger.error('Failed to test apprise config', { context: 'useSettingsStore', err });
      return { success: false, error: 'Failed to send test apprise notification' };
    }
  },

  updateIntegration: async (provider: string, config: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/admin/integrations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          config,
        }),
      });
      return res.ok;
    } catch (err) {
      clientLogger.error('Failed to update integration', {
        context: 'useSettingsStore',
        err,
        provider,
      });
      return false;
    }
  },

  checkCronStatus: async () => {
    try {
      const res = await fetch('/api/cron/status');
      const data = await res.json();
      const timestamp = data.data?.lastRun;

      if (!timestamp) {
        set({ cronStatus: { lastRun: null, status: 'error' } });
      } else {
        const diff = Date.now() - new Date(timestamp).getTime();
        let status: 'active' | 'warning' | 'error' = 'error';
        if (diff < 20 * 60 * 1000) {
          status = 'active';
        } else if (diff < 60 * 60 * 1000) {
          status = 'warning';
        } else {
          status = 'error';
        }
        set({ cronStatus: { lastRun: timestamp, status } });
      }
    } catch (error) {
      clientLogger.error('Failed to check cron status', { context: 'useSettingsStore', error });
      set({ cronStatus: { lastRun: null, status: 'error' } });
    }
  },

  fetchAdminSettings: async () => {
    set({ isLoadingAdminSettings: true });
    try {
      const res = await fetch('/api/admin/settings');
      const data = await res.json();
      if (data.success) {
        set({ adminSettings: data.data });
      }
    } catch (error) {
      clientLogger.error('Failed to fetch admin settings', { context: 'useSettingsStore', error });
    } finally {
      set({ isLoadingAdminSettings: false });
    }
  },
}));
