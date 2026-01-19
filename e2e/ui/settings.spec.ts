import { test, expect } from '@playwright/test';
import { login } from '../utils/auth-helper';

test.describe.configure({ mode: 'serial' });

test.describe('Settings Management', () => {
  const originalName = 'Admin';
  const updatedName = 'E2E Updated Name';

  test.beforeEach(async ({ page }) => {
    await login(page, 'admin@example.com', 'admin123');
    await expect(page.getByRole('heading', { level: 1, name: /Dashboard/i }).first()).toBeVisible();
  });

  test('Theme Switcher - Verify Theme Selection in Settings', async ({ page }) => {
    // Navigate to Settings page - use .first() to select user (not admin) settings
    await page
      .getByRole('link', { name: /settings/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/settings/);

    // Find the theme dropdown trigger button
    const themeTrigger = page.getByLabel(/theme/i);
    await expect(themeTrigger).toBeVisible();

    // Get current theme
    const initialTheme = await page.locator('html').getAttribute('class');
    console.log('Initial theme class:', initialTheme);

    // Click the theme dropdown to open it
    await themeTrigger.click();

    // Verify theme options are available
    await expect(page.getByRole('option', { name: /dark/i })).toBeVisible();
    await expect(page.getByRole('option', { name: /light/i })).toBeVisible();
    await expect(page.getByRole('option', { name: /system/i })).toBeVisible();

    // Select "Dark" option
    await page.getByRole('option', { name: /dark/i }).click();

    // Save settings
    await page.getByRole('button', { name: /save settings/i }).click();

    // Wait for success toast
    await expect(page.getByText('Settings saved successfully').first()).toBeVisible({
      timeout: 10000,
    });

    // Reset to light theme for other tests
    await themeTrigger.click();
    await page.getByRole('option', { name: /light/i }).click();
    await page.getByRole('button', { name: /save settings/i }).click();
    await expect(page.getByText('Settings saved successfully').first()).toBeVisible({
      timeout: 10000,
    });
  });

  test('Update Profile Name', async ({ page }) => {
    // Navigate to Settings page
    await page
      .getByRole('link', { name: /settings/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/settings/);

    // Find and fill the name field
    const nameInput = page.getByLabel(/name/i);
    await expect(nameInput).toBeVisible();

    // Clear and fill with new name
    await nameInput.clear();
    await nameInput.fill(updatedName);

    // Save settings
    await page.getByRole('button', { name: /save settings/i }).click();

    // Wait for save to complete - look for success toast
    await expect(page.getByText('Settings saved successfully').first()).toBeVisible({
      timeout: 10000,
    });

    // Navigate to dashboard to verify the save persisted
    await page
      .getByRole('link', { name: /dashboard/i })
      .first()
      .click();

    // Navigate back to settings and verify the name field still has the updated value
    await page
      .getByRole('link', { name: /settings/i })
      .first()
      .click();
    await expect(page.getByLabel(/name/i)).toHaveValue(updatedName);
  });

  test('Restore Original Name (Cleanup)', async ({ page }) => {
    // Navigate to Settings page
    await page
      .getByRole('link', { name: /settings/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/settings/);

    // Find and fill the name field
    const nameInput = page.getByLabel(/name/i);
    await expect(nameInput).toBeVisible();

    // Restore original name
    await nameInput.clear();
    await nameInput.fill(originalName);

    // Save settings
    await page.getByRole('button', { name: /save settings/i }).click();

    // Wait for save to complete
    await expect(page.getByText('Settings saved successfully').first()).toBeVisible({
      timeout: 10000,
    });
  });
});
