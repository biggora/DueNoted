import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useIsMobile } from './use-mobile';

// Store the original matchMedia
const originalMatchMedia = window.matchMedia;
const originalInnerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');

describe('useIsMobile', () => {
  beforeEach(() => {
    // Reset window.innerWidth to default desktop size
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024,
    });

    // Create a mock MediaQueryList
    const mockMediaQueryList = {
      matches: false,
      media: '(max-width: 767px)',
      onchange: null,
      addListener: vi.fn(), // Deprecated but still in use
      removeListener: vi.fn(),
      addEventListener: vi.fn((event: string, listener: EventListenerOrEventListenerObject) => {
        if (event === 'change') {
          (mockMediaQueryList as { onchange: EventListenerOrEventListenerObject | null }).onchange =
            listener;
        }
      }),
      removeEventListener: vi.fn((event: string, listener: EventListenerOrEventListenerObject) => {
        if (
          event === 'change' &&
          (mockMediaQueryList as { onchange: EventListenerOrEventListenerObject | null })
            .onchange === listener
        ) {
          (mockMediaQueryList as { onchange: EventListenerOrEventListenerObject | null }).onchange =
            null;
        }
      }),
      dispatchEvent: vi.fn(),
    };

    // Mock matchMedia to return our mock MediaQueryList
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn((query: string) => {
        mockMediaQueryList.media = query;
        mockMediaQueryList.matches = window.innerWidth < 768;
        return mockMediaQueryList;
      }),
    });
  });

  afterEach(() => {
    // Restore original matchMedia and innerWidth
    window.matchMedia = originalMatchMedia;
    if (originalInnerWidth) {
      Object.defineProperty(window, 'innerWidth', originalInnerWidth);
    }
  });

  it('should return false when window width is greater than mobile breakpoint', () => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      value: 1024,
    });

    const { result } = renderHook(() => useIsMobile());

    expect(result.current).toBe(false);
  });

  it('should return true when window width is less than mobile breakpoint', () => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      value: 500,
    });

    const { result } = renderHook(() => useIsMobile());

    expect(result.current).toBe(true);
  });

  it('should return true when window width equals mobile breakpoint', () => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      value: 767,
    });

    const { result } = renderHook(() => useIsMobile());

    expect(result.current).toBe(true);
  });

  it('should return false when window width equals breakpoint boundary', () => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      value: 768,
    });

    const { result } = renderHook(() => useIsMobile());

    expect(result.current).toBe(false);
  });

  it('should set up event listener on mount', () => {
    renderHook(() => useIsMobile());

    expect(window.matchMedia('(max-width: 767px)').addEventListener).toHaveBeenCalledWith(
      'change',
      expect.any(Function)
    );
  });

  it('should update isMobile when media query changes', () => {
    const { result } = renderHook(() => useIsMobile());

    expect(result.current).toBe(false);

    // Simulate media query change by updating window width and calling the listener
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      value: 500,
    });

    const mql = window.matchMedia('(max-width: 767px)');
    Object.defineProperty(mql, 'matches', {
      writable: true,
      value: true,
    });

    act(() => {
      // Call the onchange listener that was registered
      const listener = (mql as { onchange: (() => void) | null }).onchange;
      if (listener) listener();
    });

    expect(result.current).toBe(true);
  });

  it('should remove event listener on unmount', () => {
    const { unmount } = renderHook(() => useIsMobile());

    const mql = window.matchMedia('(max-width: 767px)');

    unmount();

    expect(mql.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('should handle multiple resize events', () => {
    const { result } = renderHook(() => useIsMobile());

    expect(result.current).toBe(false);

    const mql = window.matchMedia('(max-width: 767px)');

    // Simulate resize to mobile
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 500 });
    Object.defineProperty(mql, 'matches', { writable: true, value: true });

    act(() => {
      const listener = (mql as { onchange: (() => void) | null }).onchange;
      if (listener) listener();
    });

    expect(result.current).toBe(true);

    // Simulate resize to desktop
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 1024 });
    Object.defineProperty(mql, 'matches', { writable: true, value: false });

    act(() => {
      const listener = (mql as { onchange: (() => void) | null }).onchange;
      if (listener) listener();
    });

    expect(result.current).toBe(false);

    // Simulate resize back to mobile
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 500 });
    Object.defineProperty(mql, 'matches', { writable: true, value: true });

    act(() => {
      const listener = (mql as { onchange: (() => void) | null }).onchange;
      if (listener) listener();
    });

    expect(result.current).toBe(true);
  });
});
