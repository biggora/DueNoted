import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider, useLocale } from './locale-provider';

function LocaleConsumer() {
  const { locale, setLocale } = useLocale();

  return (
    <button type="button" onClick={() => void setLocale('ru')}>
      {locale}
    </button>
  );
}

describe('LocaleProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    document.cookie = 'locale=; path=/; max-age=0';
    document.documentElement.lang = 'en';
    document.documentElement.dir = '';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should apply the saved locale to the html element after loading', async () => {
    localStorage.setItem('locale', 'ru');

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => ({
        ok: true,
        json: async () => ({
          common: { dashboard: String(input).includes('/ru.json') ? 'Панель' : 'Dashboard' },
        }),
      }))
    );

    render(
      <LocaleProvider>
        <LocaleConsumer />
      </LocaleProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button').textContent).toBe('ru');
    });

    expect(document.documentElement.lang).toBe('ru');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.cookie).toContain('locale=ru');
  });

  it('should persist the default locale when localStorage is empty', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => ({
        ok: true,
        json: async () => ({
          common: { dashboard: String(input).includes('/ru.json') ? 'Панель' : 'Dashboard' },
        }),
      }))
    );

    render(
      <LocaleProvider defaultLocale="ru">
        <LocaleConsumer />
      </LocaleProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button').textContent).toBe('ru');
    });

    expect(document.documentElement.lang).toBe('ru');
    expect(document.documentElement.dir).toBe('ltr');
    expect(localStorage.getItem('locale')).toBe('ru');
    expect(document.cookie).toContain('locale=ru');
  });

  it('should update the html element when setLocale changes the active locale', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => ({
        ok: true,
        json: async () => ({
          common: { dashboard: String(input).includes('/ru.json') ? 'Панель' : 'Dashboard' },
        }),
      }))
    );

    render(
      <LocaleProvider>
        <LocaleConsumer />
      </LocaleProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button').textContent).toBe('en');
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button'));
    });

    await waitFor(() => {
      expect(screen.getByRole('button').textContent).toBe('ru');
    });

    expect(document.documentElement.lang).toBe('ru');
    expect(document.documentElement.dir).toBe('ltr');
    expect(localStorage.getItem('locale')).toBe('ru');
    expect(document.cookie).toContain('locale=ru');
  });
});
