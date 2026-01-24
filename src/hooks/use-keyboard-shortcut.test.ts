import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useKeyboardShortcut, useKeyShortcut } from './use-keyboard-shortcut';

describe('useKeyboardShortcut', () => {
  let addEventListenerSpy: ReturnType<typeof vi.spyOn>;
  let removeEventListenerSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    addEventListenerSpy = vi.spyOn(window, 'addEventListener');
    removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should add keydown listener on mount', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'k' }, callback));

    expect(addEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  });

  it('should call callback when key matches', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'k' }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'k' });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });

  it('should call callback when key matches with ctrlKey modifier', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'k', ctrlKey: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });

  it('should call callback when key matches with metaKey modifier', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'k', metaKey: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });

  it('should call callback when key matches with shiftKey modifier', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'K', shiftKey: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'K', shiftKey: true });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });

  it('should call callback when key matches with altKey modifier', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'k', altKey: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'k', altKey: true });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });

  it('should not call callback when key does not match', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'k' }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'j' });
    keydownHandler(event);

    expect(callback).not.toHaveBeenCalled();
  });

  it('should not call callback when modifier keys do not match', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'k', ctrlKey: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: false });
    keydownHandler(event);

    expect(callback).not.toHaveBeenCalled();
  });

  it('should match keys case-insensitively', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'K' }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'k' });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });

  it('should not add listener when disabled is true', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'k' }, callback, true));

    expect(addEventListenerSpy).not.toHaveBeenCalled();
  });

  it('should remove listener on unmount', () => {
    const callback = vi.fn();

    const { unmount } = renderHook(() => useKeyboardShortcut({ key: 'k' }, callback));

    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  });

  it('should support ctrl or meta for cross-platform compatibility', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'k', ctrlKey: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    // Test with Ctrl
    const ctrlEvent = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
    keydownHandler(ctrlEvent);
    expect(callback).toHaveBeenCalledTimes(1);

    // Test with Meta
    const metaEvent = new KeyboardEvent('keydown', { key: 'k', metaKey: true });
    keydownHandler(metaEvent);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('should not require undefined modifiers to be absent', () => {
    const callback = vi.fn();

    renderHook(() => useKeyboardShortcut({ key: 'k' }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', {
      key: 'k',
      shiftKey: true,
      altKey: true,
    });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });
});

describe('useKeyShortcut', () => {
  let addEventListenerSpy: ReturnType<typeof vi.spyOn>;
  let removeEventListenerSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    addEventListenerSpy = vi.spyOn(window, 'addEventListener');
    removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should call callback with simple key', () => {
    const callback = vi.fn();
    const preventDefaultSpy = vi.fn();

    renderHook(() => useKeyShortcut('k', {}, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];
    const event = new KeyboardEvent('keydown', { key: 'k' });
    Object.defineProperty(event, 'preventDefault', { value: preventDefaultSpy });

    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
    expect(preventDefaultSpy).toHaveBeenCalled();
  });

  it('should call callback with ctrlOrMeta modifier', () => {
    const callback = vi.fn();

    renderHook(() => useKeyShortcut('k', { ctrlOrMeta: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    // Test with Ctrl
    const ctrlEvent = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
    keydownHandler(ctrlEvent);
    expect(callback).toHaveBeenCalledTimes(1);

    // Test with Meta
    const metaEvent = new KeyboardEvent('keydown', { key: 'k', metaKey: true });
    keydownHandler(metaEvent);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('should call callback with shift modifier', () => {
    const callback = vi.fn();

    renderHook(() => useKeyShortcut('K', { shift: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'K', shiftKey: true });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });

  it('should call callback with alt modifier', () => {
    const callback = vi.fn();

    renderHook(() => useKeyShortcut('k', { alt: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'k', altKey: true });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });

  it('should call callback with combined modifiers', () => {
    const callback = vi.fn();

    renderHook(() => useKeyShortcut('k', { ctrlOrMeta: true, shift: true, alt: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      shiftKey: true,
      altKey: true,
    });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });

  it('should not call callback when modifiers do not match', () => {
    const callback = vi.fn();

    renderHook(() => useKeyShortcut('k', { ctrlOrMeta: true }, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: false, metaKey: false });
    keydownHandler(event);

    expect(callback).not.toHaveBeenCalled();
  });

  it('should not add listener when disabled is true', () => {
    const callback = vi.fn();

    renderHook(() => useKeyShortcut('k', {}, callback, true));

    expect(addEventListenerSpy).not.toHaveBeenCalled();
  });

  it('should remove listener on unmount', () => {
    const callback = vi.fn();

    const { unmount } = renderHook(() => useKeyShortcut('k', {}, callback));

    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  });

  it('should match keys case-insensitively', () => {
    const callback = vi.fn();

    renderHook(() => useKeyShortcut('K', {}, callback));

    const keydownHandler = addEventListenerSpy.mock.calls[0][1];

    const event = new KeyboardEvent('keydown', { key: 'k' });
    keydownHandler(event);

    expect(callback).toHaveBeenCalledWith(event);
  });
});
