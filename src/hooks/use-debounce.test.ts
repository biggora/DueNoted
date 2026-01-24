import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDebounce } from './use-debounce';

describe('useDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return initial value immediately', () => {
    const { result } = renderHook(() => useDebounce('initial', 500));
    expect(result.current).toBe('initial');
  });

  it('should return the same value before delay', () => {
    const { result, rerender } = renderHook(({ value, delay }) => useDebounce(value, delay), {
      initialProps: { value: 'initial', delay: 500 },
    });

    expect(result.current).toBe('initial');

    rerender({ value: 'updated', delay: 500 });

    // Value should still be initial before delay
    expect(result.current).toBe('initial');
  });

  it('should return updated value after delay', () => {
    const { result, rerender } = renderHook(({ value, delay }) => useDebounce(value, delay), {
      initialProps: { value: 'initial', delay: 500 },
    });

    expect(result.current).toBe('initial');

    rerender({ value: 'updated', delay: 500 });

    // Fast-forward past the delay
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current).toBe('updated');
  });

  it('should reset timer on value change', () => {
    const { result, rerender } = renderHook(({ value, delay }) => useDebounce(value, delay), {
      initialProps: { value: 'initial', delay: 500 },
    });

    rerender({ value: 'first', delay: 500 });

    // Advance partially
    act(() => {
      vi.advanceTimersByTime(250);
    });

    // Value should still be initial
    expect(result.current).toBe('initial');

    // Change value again before timer completes
    rerender({ value: 'second', delay: 500 });

    // Advance another 250ms (total 500ms from first change)
    act(() => {
      vi.advanceTimersByTime(250);
    });

    // Should still be initial because timer was reset
    expect(result.current).toBe('initial');

    // Advance another 500ms from the second change
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Now it should be second
    expect(result.current).toBe('second');
  });

  it('should use default delay of 500ms', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value), {
      initialProps: { value: 'initial' },
    });

    rerender({ value: 'updated' });

    act(() => {
      vi.advanceTimersByTime(499);
    });

    expect(result.current).toBe('initial');

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(result.current).toBe('updated');
  });

  it('should handle undefined delay', () => {
    const { result, rerender } = renderHook(({ value, delay }) => useDebounce(value, delay), {
      initialProps: { value: 'initial', delay: undefined },
    });

    rerender({ value: 'updated', delay: undefined });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current).toBe('updated');
  });

  it('should work with number values', () => {
    const { result, rerender } = renderHook(({ value, delay }) => useDebounce(value, delay), {
      initialProps: { value: 0, delay: 500 },
    });

    expect(result.current).toBe(0);

    rerender({ value: 42, delay: 500 });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current).toBe(42);
  });

  it('should work with object values', () => {
    const initialObj = { foo: 'bar' };
    const updatedObj = { foo: 'baz' };

    const { result, rerender } = renderHook(({ value, delay }) => useDebounce(value, delay), {
      initialProps: { value: initialObj, delay: 500 },
    });

    expect(result.current).toEqual(initialObj);

    rerender({ value: updatedObj, delay: 500 });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current).toEqual(updatedObj);
  });

  it('should clean up timer on unmount', () => {
    const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');

    const { unmount } = renderHook(({ value }) => useDebounce(value, 500), {
      initialProps: { value: 'initial' },
    });

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
  });

  it('should handle rapid value changes', () => {
    const { result, rerender } = renderHook(({ value, delay }) => useDebounce(value, delay), {
      initialProps: { value: 'v0', delay: 100 },
    });

    // Rapid changes
    for (let i = 1; i <= 10; i++) {
      rerender({ value: `v${i}`, delay: 100 });
    }

    // Advance to just before the debounce period from the last change
    act(() => {
      vi.advanceTimersByTime(99);
    });

    expect(result.current).toBe('v0');

    // Advance past the debounce period
    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(result.current).toBe('v10');
  });
});
