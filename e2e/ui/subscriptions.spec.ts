import { test, expect } from '@playwright/test';
import { login } from '../utils/auth-helper';

test.describe.configure({ mode: 'serial' });

test.describe('Subscriptions Management', () => {
  const subName = 'E2E Test Subscription';

  test.beforeAll(async () => {
    // ...
  });

  test.beforeEach(async ({ page }) => {
    console.log('DEBUG: Logging in...');
    await login(page, 'admin@example.com', 'admin123');

    // Wait for dashboard to load after login
    await expect(page.getByRole('heading', { level: 1, name: /Dashboard/i }).first()).toBeVisible();

    console.log('DEBUG: Navigating to subscriptions via sidebar...');
    // Use sidebar navigation instead of page.goto() to preserve session
    await page.getByRole('link', { name: /subscriptions/i }).click();
    console.log('DEBUG: Waiting for subscriptions page...');
    await expect(page).toHaveURL(/\/subscriptions/);
  });

  test('Create Subscription', async ({ page }) => {
    console.log('DEBUG: Checking for Add Button...');
    const addButton = page.getByRole('button', { name: /add subscription/i }).first();
    await expect(addButton).toBeVisible({ timeout: 10000 });
    await addButton.click();

    console.log('DEBUG: Dialog opened?');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Fill form using more precise locators
    await dialog.locator('input[name="name"]').fill(subName);
    await dialog.locator('input[name="amount"]').fill('29.99');

    // Category Select - find the one with the Label "Category" inside the dialog
    // We can use the button's placeholder text too
    await dialog.getByRole('combobox').first().click();
    await page.getByRole('option', { name: /entertainment/i }).click();

    // Submit
    await dialog.getByRole('button', { name: /^add$/i }).click();

    // Wait for dialog to close
    await expect(dialog).not.toBeVisible({ timeout: 15000 });

    // Verify it appears in the list (use first() in case of duplicates from previous runs)
    await expect(page.locator('h3', { hasText: subName }).first()).toBeVisible({ timeout: 15000 });
  });

  test('Edit Subscription', async ({ page }) => {
    // Find the card using data-slot attribute
    const card = page
      .locator('[data-slot="card"]', { has: page.locator('h3', { hasText: subName }) })
      .first();
    await expect(card).toBeVisible();

    // Click the dropdown toggle (it's a button in the card)
    await card.locator('button').first().click();

    // Click Edit in dropdown
    await page.getByRole('menuitem', { name: /edit/i }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Update amount
    await dialog.locator('input[name="amount"]').fill('39.99');

    // Save
    await dialog.getByRole('button', { name: /save/i }).click();

    // Wait for dialog to close
    await expect(dialog).not.toBeVisible({ timeout: 15000 });

    // Verify updated amount
    await expect(card.locator('text=39.99')).toBeVisible();
  });

  test('Delete Subscription', async ({ page }) => {
    // Find the card using data-slot attribute
    const card = page
      .locator('[data-slot="card"]', { has: page.locator('h3', { hasText: subName }) })
      .first();
    await expect(card).toBeVisible();

    // Click More
    await card.getByRole('button').first().click();

    // Click Delete
    await page.getByRole('menuitem', { name: /delete/i }).click();

    // Confirmation dialog - uses default "Continue" text
    const confirmButton = page.getByRole('button', { name: /continue/i });
    await confirmButton.click();

    // Verify it's gone
    await expect(page.locator('h3', { hasText: subName })).not.toBeVisible({ timeout: 10000 });
  });
});
