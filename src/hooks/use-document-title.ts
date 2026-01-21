'use client';

import { useEffect } from 'react';
import { APP_NAME } from '@/lib/constants';

/**
 * Hook to set the document title for client-side pages.
 * Automatically appends the app name suffix.
 *
 * @param title - The page title (e.g., "Reminders")
 * @param withSuffix - Whether to append the app name (default: true)
 */
export function useDocumentTitle(title: string, withSuffix = true) {
  useEffect(() => {
    const fullTitle = withSuffix ? `${title} | ${APP_NAME}` : title;
    document.title = fullTitle;

    // Restore original title on unmount (optional, for SPA navigation)
    return () => {
      document.title = APP_NAME;
    };
  }, [title, withSuffix]);
}
