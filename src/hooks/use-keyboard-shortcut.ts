'use client';

import { useEffect } from 'react';

type KeyCombo = {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
};

export function useKeyboardShortcut(
  combo: KeyCombo,
  callback: (event: KeyboardEvent) => void,
  disabled = false
) {
  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const isKeyMatch = event.key.toLowerCase() === combo.key.toLowerCase();
      const isShiftMatch = combo.shiftKey === undefined || event.shiftKey === combo.shiftKey;
      const isAltMatch = combo.altKey === undefined || event.altKey === combo.altKey;

      // For cross-platform support (Cmd on Mac, Ctrl on Windows)
      const isModMatch = combo.ctrlKey || combo.metaKey ? event.ctrlKey || event.metaKey : true;

      if (isKeyMatch && isModMatch && isShiftMatch && isAltMatch) {
        // Only prevent default if it's a shortcut we definitely want to override
        // event.preventDefault();
        callback(event);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [combo, callback, disabled]);
}

/**
 * Enhanced version that handles platform-specific modifiers (Cmd/Ctrl)
 */
export function useKeyShortcut(
  key: string,
  modifiers: { ctrlOrMeta?: boolean; shift?: boolean; alt?: boolean } = {},
  callback: (event: KeyboardEvent) => void,
  disabled = false
) {
  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const isKeyMatch = event.key.toLowerCase() === key.toLowerCase();

      const ctrlOrMeta = modifiers.ctrlOrMeta
        ? event.ctrlKey || event.metaKey
        : !event.ctrlKey && !event.metaKey;
      const shift = modifiers.shift ? event.shiftKey : !event.shiftKey;
      const alt = modifiers.alt ? event.altKey : !event.altKey;

      if (isKeyMatch && ctrlOrMeta && shift && alt) {
        event.preventDefault();
        callback(event);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [key, modifiers.ctrlOrMeta, modifiers.shift, modifiers.alt, callback, disabled]);
}
