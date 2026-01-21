import { test, expect } from '@playwright/test';
import { login } from '../utils/auth-helper';

test.describe.configure({ mode: 'serial' });

test.describe('Documents Management', () => {
  const docName = 'E2E Test Document';

  test.beforeEach(async ({ page }) => {
    // Log in and navigate to documents
    await login(page, 'admin@example.com', 'admin123');

    // Wait for dashboard to load after login
    await expect(page.getByRole('heading', { level: 1, name: /Dashboard/i }).first()).toBeVisible();

    // Navigate via sidebar to preserve session
    await page.getByRole('link', { name: /documents/i }).click();
    await expect(page).toHaveURL(/\/documents/);

    // Wait for loading to finish
    await expect(page.locator('.animate-spin')).not.toBeVisible();
  });

  test('Create Document', async ({ page }) => {
    // Click Add Document button
    const addButton = page.getByRole('button', { name: /add document/i }).first();
    await expect(addButton).toBeVisible({ timeout: 10000 });
    await addButton.click();

    // Dialog should open
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Fill form - Name
    await dialog.locator('input[name="name"]').fill(docName);

    // Type is already set to 'passport' by default, keep it

    // Fill Document Number (optional)
    await dialog.locator('input[name="documentNumber"]').fill('AB1234567');

    // Fill Issuing Authority (optional)
    await dialog.locator('input[name="issuingAuthority"]').fill('US Government');

    // Expiry Date - we need to click the button and select a date
    // The default date is set, so we can just proceed
    // Or we can pick a specific date from the calendar

    // Submit - the button says "Add" when creating
    const submitButton = dialog.getByRole('button', { name: /add/i });
    await expect(submitButton).toBeEnabled();
    await submitButton.click();

    // Wait for dialog to close
    await expect(dialog).not.toBeVisible({ timeout: 15000 });

    // Verify it appears in the list
    await expect(page.locator('h3', { hasText: docName }).first()).toBeVisible({ timeout: 15000 });
  });

  test('Edit Document', async ({ page }) => {
    // Find the card using data-slot attribute
    const card = page
      .locator('[data-slot="card"]', { has: page.locator('h3', { hasText: docName }) })
      .first();
    await expect(card).toBeVisible();

    // Click the dropdown toggle (the More button)
    await card.locator('button').first().click();

    // Click Edit in dropdown
    await page.getByRole('menuitem', { name: /edit/i }).click();

    // Dialog should open
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Update the document name
    await dialog.locator('input[name="name"]').fill(docName + ' (Updated)');

    // Save - the button says "Save" when editing
    await dialog.getByRole('button', { name: /save/i }).click();

    // Wait for dialog to close
    await expect(dialog).not.toBeVisible({ timeout: 15000 });

    // Verify the updated name is visible
    await expect(
      page.locator('h3', { hasText: /E2E Test Document \(Updated\)/i }).first()
    ).toBeVisible({
      timeout: 15000,
    });
  });

  test('Delete Document', async ({ page }) => {
    // Find the card (with the updated name) using data-slot attribute
    const card = page
      .locator('[data-slot="card"]', { has: page.locator('h3', { hasText: /E2E Test Document/i }) })
      .first();
    await expect(card).toBeVisible();

    // Click the dropdown toggle
    await card.getByRole('button').first().click();

    // Click Delete
    await page.getByRole('menuitem', { name: /delete/i }).click();

    // Confirmation dialog - uses default "Continue" text
    const confirmButton = page.getByRole('button', { name: /continue/i });
    await confirmButton.click();

    // Verify it's gone
    await expect(page.locator('h3', { hasText: /E2E Test Document/i })).not.toBeVisible({
      timeout: 10000,
    });
  });
});
