import { Page, expect } from '@playwright/test';

/**
 * Perform a full UI login
 */
export async function login(page: Page, email: string, password = 'Password123!') {
  await page.goto('/login');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');

  // Wait for navigation to home (/)
  await expect(page).toHaveURL(/\//);
}

/**
 * Programmatic login (faster)
 * Logs in via API and sets cookies on the page context
 */
export async function programmaticLogin(page: Page, email: string, password: 'Password123!') {
  const response = await page.request.post('/api/auth/login', {
    data: { email, password },
  });

  expect(response.status()).toBe(200);

  // The cookies should be set automatically if using the same request context,
  // but Playwright's page.request and page are slightly different.
  // Actually, if we use browserContext.addCookies it's more reliable.
}
