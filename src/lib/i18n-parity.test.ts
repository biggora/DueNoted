import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

function readLocale(locale: 'en' | 'ru') {
  return JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'locales', `${locale}.json`), 'utf8')
  ) as Record<string, unknown>;
}

function flattenLocale(
  value: Record<string, unknown>,
  prefix = ''
): Record<string, string | number | boolean | null> {
  const result: Record<string, string | number | boolean | null> = {};

  for (const [key, nestedValue] of Object.entries(value)) {
    const nextKey = prefix ? `${prefix}.${key}` : key;

    if (
      nestedValue !== null &&
      typeof nestedValue === 'object' &&
      !Array.isArray(nestedValue)
    ) {
      Object.assign(result, flattenLocale(nestedValue as Record<string, unknown>, nextKey));
      continue;
    }

    result[nextKey] = nestedValue as string | number | boolean | null;
  }

  return result;
}

describe('locale parity', () => {
  const en = flattenLocale(readLocale('en'));
  const ru = flattenLocale(readLocale('ru'));
  const auditKeys = [
    'auth.createAccount',
    'auth.terms',
    'auth.privacy',
    'auth.forgotPasswordSubmit',
    'auth.sendingResetLink',
    'auth.resetEmailSent',
    'auth.resetEmailSentDesc',
    'auth.signIn',
    'documents.allTypes',
    'documents.trackedDocuments',
    'documents.activeDocuments',
    'documents.expiringIn30Days',
    'documents.actionRequired',
    'notifications.filters.allTypes',
    'notifications.filters.allStatus',
    'notifications.filters.type',
    'notifications.filters.status',
    'notifications.filters.reset',
    'notifications.filters.info',
    'notifications.filters.warning',
    'notifications.filters.danger',
    'notifications.filters.read',
    'notifications.filters.unread',
    'common.actions',
    'common.gridView',
    'common.listView',
    'common.page',
    'common.previous',
    'common.next',
    'common.openActionsMenu',
    'common.items',
    'common.total',
    'common.pageOf',
  ];

  it('should include every EN key in RU', () => {
    expect(Object.keys(ru).sort()).toEqual(Object.keys(en).sort());
  });

  it('should include the audit keys in both locales', () => {
    for (const key of auditKeys) {
      expect(en[key]).toBeTruthy();
      expect(ru[key]).toBeTruthy();
    }
  });
});
