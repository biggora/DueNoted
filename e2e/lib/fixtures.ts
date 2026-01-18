import { test as base, expect, APIRequestContext } from '@playwright/test';

export const test = base.extend<{
  apiClient: APIRequestContext;
}>({
  apiClient: async ({ playwright }, run) => {
    const context = await playwright.request.newContext({
      baseURL: process.env.BASE_URL || 'http://localhost:3001',
      extraHTTPHeaders: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    });
    await run(context);
    await context.dispose();
  },
});

export { expect };
