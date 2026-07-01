import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SettingsPage from './page';

const pageMocks = vi.hoisted(() => ({
  updateProfile: vi.fn(),
  setLocale: vi.fn(),
  importData: vi.fn(),
  user: {
    name: 'Test User',
    locale: 'en',
    theme: 'system',
    currency: 'USD',
    defaultReminderDays: [30, 7, 1],
    defaultSubscriptionReminder: { leadTime: 3, repeat: 'once_daily' },
    defaultDocumentReminder: { leadTime: '3m', repeat: 'weekly' },
    notificationWebhook: {
      enabled: false,
      url: '',
      hasSecret: false,
      events: ['reminder', 'subscription', 'document'],
    },
  },
}));

vi.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({
    user: pageMocks.user,
    isLoading: false,
    updateProfile: pageMocks.updateProfile,
  }),
}));

vi.mock('@/providers/locale-provider', () => ({
  useLocale: () => ({
    t: (key: string, fallback?: string) => fallback ?? key,
    setLocale: pageMocks.setLocale,
    locale: 'en',
  }),
}));

vi.mock('@/hooks/use-document-title', () => ({
  useDocumentTitle: vi.fn(),
}));

vi.mock('@/hooks/use-settings', () => ({
  useSettings: () => ({
    importData: pageMocks.importData,
  }),
}));

vi.mock('@/components/settings/profile-settings', () => ({
  ProfileSettings: () => <div>Profile settings section</div>,
}));

vi.mock('@/components/settings/notification-preferences', () => ({
  NotificationPreferences: () => <div>Notification preferences section</div>,
}));

vi.mock('@/components/settings/password-change', () => ({
  PasswordChange: () => <div>Password change form</div>,
}));

vi.mock('@/components/settings/api-keys-settings', () => ({
  ApiKeysSettings: () => <div>API keys settings</div>,
}));

vi.mock('@/components/settings/document-types-settings', () => ({
  DocumentTypesSettings: () => <div>Document types settings</div>,
}));

vi.mock('@/components/shared/page-header', () => ({
  PageHeader: ({ title, description }: { title: string; description: string }) => (
    <header>
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  ),
}));

vi.mock('@/components/settings/data-export', () => ({
  DataExport: () => (
    <div>
      <p>Export your data</p>
      <button type="button">Export JSON</button>
    </div>
  ),
}));

describe('SettingsPage', () => {
  it('renders data management with export and import controls', () => {
    render(<SettingsPage />);

    expect(screen.getByText('Data Management')).toBeTruthy();
    expect(screen.getByText('Export your data')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Export JSON' })).toBeTruthy();

    expect(screen.getByText('Import Type')).toBeTruthy();
    expect(screen.getByText('Full Backup (JSON)')).toBeTruthy();
    expect(screen.getByLabelText('File')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Import' })).toBeTruthy();
  });
});
