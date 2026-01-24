import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDocumentTitle } from './use-document-title';

// Mock APP_NAME constant
vi.mock('@/lib/constants', () => ({
  APP_NAME: 'TestApp',
}));

describe('useDocumentTitle', () => {
  const originalTitle = document.title;

  beforeEach(() => {
    document.title = originalTitle;
  });

  afterEach(() => {
    document.title = originalTitle;
  });

  it('should set document title with app name suffix by default', () => {
    renderHook(() => useDocumentTitle('Dashboard'));

    expect(document.title).toBe('Dashboard | TestApp');
  });

  it('should set document title without suffix when withSuffix is false', () => {
    renderHook(() => useDocumentTitle('Dashboard', false));

    expect(document.title).toBe('Dashboard');
  });

  it('should update title when title parameter changes', () => {
    const { rerender } = renderHook(({ title }) => useDocumentTitle(title), {
      initialProps: { title: 'Dashboard' },
    });

    expect(document.title).toBe('Dashboard | TestApp');

    rerender({ title: 'Settings' });

    expect(document.title).toBe('Settings | TestApp');
  });

  it('should update when withSuffix parameter changes', () => {
    const { rerender } = renderHook(
      ({ title, withSuffix }) => useDocumentTitle(title, withSuffix),
      { initialProps: { title: 'Dashboard', withSuffix: true } }
    );

    expect(document.title).toBe('Dashboard | TestApp');

    rerender({ title: 'Dashboard', withSuffix: false });

    expect(document.title).toBe('Dashboard');
  });

  it('should restore original title on unmount', () => {
    const { unmount } = renderHook(() => useDocumentTitle('Dashboard'));

    expect(document.title).toBe('Dashboard | TestApp');

    unmount();

    expect(document.title).toBe('TestApp');
  });

  it('should handle empty title', () => {
    const { unmount } = renderHook(() => useDocumentTitle(''));

    // Empty title with suffix results in "| TestApp"
    expect(document.title).toMatch(/\|\s?TestApp/);

    unmount();
    // After unmount, should restore to TestApp
    expect(document.title).toBe('TestApp');
  });

  it('should handle title with special characters', () => {
    renderHook(() => useDocumentTitle('User\'s "Special" Page'));

    expect(document.title).toBe('User\'s "Special" Page | TestApp');
  });

  it('should handle multiple remount cycles', () => {
    const { rerender, unmount } = renderHook(({ title }) => useDocumentTitle(title), {
      initialProps: { title: 'Dashboard' },
    });

    expect(document.title).toBe('Dashboard | TestApp');

    rerender({ title: 'Settings' });
    expect(document.title).toBe('Settings | TestApp');

    unmount();
    expect(document.title).toBe('TestApp');
  });
});
