'use client';

import { useSettingsStore } from '@/store/use-settings-store';
import { useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';

export type { ReminderDefaults } from '@/store/use-settings-store';
export type { DocumentType } from '@/types';

export function useSettings() {
  const reminderDefaults = useSettingsStore((state) => state.reminderDefaults);
  const documentTypes = useSettingsStore((state) => state.documentTypes);
  const isLoadingDefaults = useSettingsStore((state) => state.isLoadingDefaults);
  const isLoadingDocumentTypes = useSettingsStore((state) => state.isLoadingDocumentTypes);
  const cronStatus = useSettingsStore((state) => state.cronStatus);
  const adminSettings = useSettingsStore((state) => state.adminSettings);
  const isLoadingAdminSettings = useSettingsStore((state) => state.isLoadingAdminSettings);

  const fetchReminderDefaults = useSettingsStore((state) => state.fetchReminderDefaults);
  const fetchDocumentTypes = useSettingsStore((state) => state.fetchDocumentTypes);
  const addDocumentType = useSettingsStore((state) => state.addDocumentType);
  const deleteDocumentType = useSettingsStore((state) => state.deleteDocumentType);
  const updateReminderDefaults = useSettingsStore((state) => state.updateReminderDefaults);
  const importData = useSettingsStore((state) => state.importData);
  const updateSmtpConfig = useSettingsStore((state) => state.updateSmtpConfig);
  const testSmtpConfig = useSettingsStore((state) => state.testSmtpConfig);
  const updateWebhookConfig = useSettingsStore((state) => state.updateWebhookConfig);
  const testWebhookConfig = useSettingsStore((state) => state.testWebhookConfig);
  const updateAppriseConfig = useSettingsStore((state) => state.updateAppriseConfig);
  const testAppriseConfig = useSettingsStore((state) => state.testAppriseConfig);
  const updateIntegration = useSettingsStore((state) => state.updateIntegration);
  const checkCronStatus = useSettingsStore((state) => state.checkCronStatus);
  const fetchAdminSettings = useSettingsStore((state) => state.fetchAdminSettings);

  const { user } = useAuth(); // Optional dependency for defaults

  const fetchDefaults = useCallback(() => {
    return fetchReminderDefaults(user || undefined);
  }, [fetchReminderDefaults, user]);

  return {
    reminderDefaults,
    documentTypes,
    isLoadingDefaults,
    isLoadingDocumentTypes,
    fetchReminderDefaults: fetchDefaults,
    fetchDocumentTypes,
    addDocumentType,
    deleteDocumentType,
    updateReminderDefaults,
    importData,
    updateSmtpConfig,
    testSmtpConfig,
    updateWebhookConfig,
    testWebhookConfig,
    updateAppriseConfig,
    testAppriseConfig,
    updateIntegration,
    cronStatus,
    checkCronStatus,
    adminSettings,
    isLoadingAdminSettings,
    fetchAdminSettings,
  };
}
