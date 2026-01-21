import { test, expect } from '@playwright/test';
import { login } from '../utils/auth-helper';

test.describe('Dashboard UI', () => {
  test.beforeEach(async ({ page }) => {
    // Log in with the seeded admin user (or any user)
    await login(page, 'admin@example.com', 'admin123');
  });

  test('Layout Rendering', async ({ page }) => {
    // Wait for the h1 to appear
    await page.waitForSelector('h1', { state: 'visible' });

    const h1Content = await page.textContent('h1');
    console.log('DEBUG: H1 content is:', h1Content);

    // Verify Sidebar is present
    await expect(page.locator('[data-slot="sidebar"]').first()).toBeVisible();

    // Verify Header exists and contains Dashboard text
    await expect(page.getByRole('heading', { level: 1, name: /Dashboard/i }).first()).toBeVisible();
  });

  test('Widget Presence', async ({ page }) => {
    // Verify "Upcoming Deadlines" widget exists
    await expect(page.locator('text=Upcoming Deadlines')).toBeVisible();

    // Verify "Spending Trend" widget exists
    await expect(page.locator('text=Spending Trend')).toBeVisible();

    // Verify "Recent Subscriptions" widget or section
    await expect(page.locator('text=Recent Subscriptions')).toBeVisible();
  });

  test('Navigation Links', async ({ page }) => {
    // Click "Subscriptions" link in sidebar
    await page.getByRole('link', { name: /subscriptions/i }).click();
    await expect(page).toHaveURL(/\/subscriptions/);

    // Click "Documents" link in sidebar
    await page.getByRole('link', { name: /documents/i }).click();
    await expect(page).toHaveURL(/\/documents/);

    // Click "Dashboard" or home link in sidebar
    await page.getByRole('link', { name: /dashboard/i }).click();
    await expect(page).toHaveURL(/\//);
  });
  test('Language Switching', async ({ page }) => {
    // Wait for translations to load
    await page.waitForTimeout(1000);

    // Find language switcher button (uses Languages icon or screen reader text)
    // Assuming the "Language" text is present for screen readers
    const langButton = page
      .getByRole('button')
      .filter({ has: page.locator('svg.lucide-languages') });
    await langButton.click();

    // Select Russian
    await page.getByRole('menuitem', { name: 'Русский' }).click();

    // Verify H1 changes to Russian translation
    await expect(page.getByRole('heading', { level: 1 }).first()).toHaveText('Панель управления');
    // Also verify widget title translation
    await expect(page.locator('text=Предстоящие сроки')).toBeVisible();

    // Switch back to English
    await langButton.click();
    await page.getByRole('menuitem', { name: 'English' }).click();

    // Verify H1 changes back to English
    await expect(page.getByRole('heading', { level: 1 }).first()).toHaveText('Dashboard');
  });
});
