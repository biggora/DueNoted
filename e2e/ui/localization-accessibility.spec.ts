import { test, expect, type Page } from '@playwright/test';
import { login } from '../utils/auth-helper';

const MOBILE_VIEWPORT = { width: 390, height: 844 };

async function setRussianLocale(page: Page) {
  await page.addInitScript(() => localStorage.setItem('locale', 'ru'));
}

async function expectNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(hasOverflow).toBe(false);
}

async function loginWithRussianLocale(page: Page) {
  await setRussianLocale(page);
  await login(page, 'admin@example.com', 'admin123');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
}

test.describe('Localization and accessibility regressions', () => {
  test('public auth pages in RU avoid targeted English fallback strings', async ({ page }) => {
    await setRussianLocale(page);

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'С возвращением' })).toBeVisible();
    await expect(page.getByText('Welcome Back', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Enter your credentials to login', { exact: true })).toHaveCount(0);

    await page.goto('/register');
    await expect(page.getByRole('heading', { name: 'Создать аккаунт' })).toBeVisible();
    await expect(page.getByText('Create Account', { exact: true })).toHaveCount(0);
    await expect(
      page.getByText('Enter your details below to create your account', { exact: true })
    ).toHaveCount(0);

    await page.goto('/forgot-password');
    await expect(page.getByRole('heading', { name: 'Забыли пароль?' })).toBeVisible();
    await expect(page.getByText('Forgot Password?', { exact: true })).toHaveCount(0);
    await expect(
      page.getByText("Enter your email and we'll send you a reset link", { exact: true })
    ).toHaveCount(0);
  });

  test('documents dashboard metrics stay localized in RU', async ({ page }) => {
    await loginWithRussianLocale(page);

    await page.goto('/documents');
    await expect(page).toHaveURL(/\/documents/);
    await expect(page.getByText('Отслеживаемые документы', { exact: true })).toBeVisible();

    for (const englishMetric of [
      'Tracked Documents',
      'Active Documents',
      'Expiring in 30 days',
      'Action required',
    ]) {
      await expect(page.getByText(englishMetric, { exact: true })).toHaveCount(0);
    }
  });

  test('mobile notifications page uses ru lang and avoids horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE_VIEWPORT);
    await loginWithRussianLocale(page);

    await page.goto('/notifications');
    await expect(page).toHaveURL(/\/notifications/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page.getByRole('heading', { name: 'Уведомления' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test('mobile admin users page keeps user card fields readable without overflow', async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE_VIEWPORT);
    await loginWithRussianLocale(page);

    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/admin\/users/);
    await expect(page.getByRole('heading', { name: 'Пользователи' }).first()).toBeVisible();
    await expect(page.getByText('admin@example.com', { exact: true })).toBeVisible();
    await expect(page.getByText('admin', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Язык:', { exact: false }).first()).toBeVisible();
    await expect(page.getByText('Создан:', { exact: false }).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test('mobile docs page keeps layout contained and shows English availability note', async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE_VIEWPORT);

    await page.goto('/docs');
    await expect(page.getByRole('heading', { name: 'API Documentation' })).toBeVisible();
    await expect(
      page.getByText('API documentation is currently available in English.', { exact: true })
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});
