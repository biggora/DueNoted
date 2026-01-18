import { test, expect } from '@playwright/test';
import { login } from '../utils/auth-helper';

test.describe.configure({ mode: 'serial' });

test.describe('Categories Management', () => {
  const customCategoryName = 'E2E Custom Cat';

  test.beforeEach(async ({ page }) => {
    await login(page, 'admin@example.com', 'admin123');
    await expect(page.getByRole('heading', { level: 1, name: /Dashboard/i }).first()).toBeVisible();
  });

  test('Create Custom Category', async ({ page }) => {
    // Navigate to Categories page - use .first() to select user (not admin) categories
    await page
      .getByRole('link', { name: /categories/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/categories/);

    // Click "Add Category" button
    const addButton = page.getByRole('button', { name: /add category/i }).first();
    await expect(addButton).toBeVisible({ timeout: 10000 });
    await addButton.click();

    // Wait for dialog to open - use .first() because there might be other dialogs/popovers
    const dialog = page.getByRole('dialog').first();
    await expect(dialog).toBeVisible();

    // Fill form - name
    await dialog.locator('input[name="name"]').fill(customCategoryName);

    // Select a color - click the first color swatch button
    const colorButton = dialog.locator('button[type="button"]').first();
    await expect(colorButton).toBeVisible();
    await colorButton.click();

    // Submit the form - button says "Save" not "Add"
    await dialog.getByRole('button', { name: /save/i }).click();

    // Wait for dialog to close - use .first() for the main dialog
    await expect(page.getByRole('dialog').first()).not.toBeVisible();

    // Verify category appears in the list
    await expect(page.locator('h3', { hasText: customCategoryName }).first()).toBeVisible({
      timeout: 15000,
    });

    // Verify it shows as "Custom" badge (not system) - use .first() to handle duplicates
    const card = page
      .locator('.group', { has: page.locator('h3', { hasText: customCategoryName }) })
      .first();
    await expect(card.locator('text=Custom').first()).toBeVisible();
  });

  test('Verify Custom Category in Subscription Form', async ({ page }) => {
    // Navigate to Subscriptions page
    await page
      .getByRole('link', { name: /subscriptions/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/subscriptions/);

    // Click "Add Subscription" button
    const addButton = page.getByRole('button', { name: /add subscription/i }).first();
    await expect(addButton).toBeVisible({ timeout: 10000 });
    await addButton.click();

    // Wait for dialog to open
    const dialog = page.getByRole('dialog').first();
    await expect(dialog).toBeVisible();

    // Open the category dropdown
    const categorySelect = dialog.getByRole('combobox').first();
    await expect(categorySelect).toBeVisible();
    await categorySelect.click();

    // Look for our custom category in the dropdown options - use .first() to handle duplicates
    await expect(
      page.getByRole('option', { name: new RegExp(customCategoryName, 'i') }).first()
    ).toBeVisible({
      timeout: 5000,
    });

    // Click outside the dialog to close it - click on the overlay
    await page.locator('[data-state="open"]').first().click();
    await page.waitForTimeout(500);
  });

  test('Delete Custom Category (Cleanup)', async ({ page }) => {
    // Navigate to Categories page
    await page
      .getByRole('link', { name: /categories/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/categories/);

    // Find and delete the custom category
    const card = page
      .locator('.group', { has: page.locator('h3', { hasText: customCategoryName }) })
      .first();

    if (await card.isVisible({ timeout: 5000 }).catch(() => false)) {
      // Click the more options button
      await card.getByRole('button').first().click();

      // Click Delete in dropdown
      await page.getByRole('menuitem', { name: /delete/i }).click();

      // Confirm deletion - button says "Delete"
      const confirmButton = page.getByRole('button', { name: /delete/i }).first();
      await confirmButton.click();

      // Verify it's gone
      await expect(page.locator('h3', { hasText: customCategoryName })).not.toBeVisible({
        timeout: 10000,
      });
    }
  });
});
