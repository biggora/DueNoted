import { test, expect } from '@playwright/test';

test.describe('Authentication UI', () => {
  const timestamp = Date.now();
  const testUser = {
    name: 'E2E User',
    email: `ui_test_${timestamp}@example.com`,
    password: 'Password123!',
  };

  test('User Registration', async ({ page }) => {
    await page.goto('/register');

    // Fill the registration form
    await page.fill('input[name="name"]', testUser.name);
    await page.fill('input[name="email"]', testUser.email);
    await page.fill('input[name="password"]', testUser.password);

    // Submit
    await page.click('button[type="submit"]');

    // Should be redirected to home (dashboard)
    await expect(page).toHaveURL(/\//);
  });

  test('User Login', async ({ page }) => {
    await page.goto('/login');

    // Fill the login form
    await page.fill('input[name="email"]', testUser.email);
    await page.fill('input[name="password"]', testUser.password);

    // Submit
    await page.click('button[type="submit"]');

    // Should be redirected to home (dashboard)
    await expect(page).toHaveURL(/\//);
  });

  test('Login Validation - Invalid Credentials', async ({ page }) => {
    await page.goto('/login');

    await page.fill('input[name="email"]', 'wrong@example.com');
    await page.fill('input[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    // Verify toast error
    await expect(page.locator('text=Invalid credentials')).toBeVisible();
  });

  test('Login Validation - Empty Fields', async ({ page }) => {
    await page.goto('/login');

    await page.click('button[type="submit"]');

    // Verify field validation errors
    await expect(page.locator('text=Invalid email')).toBeVisible();
    await expect(page.locator('text=Required field')).toBeVisible();
  });

  test('Logout', async ({ page }) => {
    // First login
    await page.goto('/login');
    await page.fill('input[name="email"]', testUser.email);
    await page.fill('input[name="password"]', testUser.password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\//);

    // Click Logout button in Sidebar
    // The sidebar might be collapsed on smaller screens, but Playwright usually handles it.
    // It has the text/tooltip "Logout"
    await page
      .locator('button')
      .filter({ has: page.locator('svg.lucide-log-out') })
      .first()
      .click();

    // Should be redirected to login
    await expect(page).toHaveURL(/\/login/);
  });

  test('Route Protection', async ({ page }) => {
    // Try to access dashboard directly without session
    // Using /subscriptions as it's definitely protected and not /
    await page.goto('/subscriptions');

    // Should be redirected to login
    await expect(page).toHaveURL(/\/login/);
  });
});
