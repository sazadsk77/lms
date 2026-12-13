import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
] as const;

test.describe('LMS v3 Phase 02 & Phase 03 browser verification', () => {
  test('renders public login page, error pages, and excludes dev showcase in production', async ({
    page,
  }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /sign in to lms v3/i })).toBeVisible();

    await page.goto('/unauthorized');
    await expect(page.getByRole('heading', { name: /access denied/i })).toBeVisible();

    await page.goto('/unsupported-role');
    await expect(page.getByRole('heading', { name: /portal not available/i })).toBeVisible();

    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { name: /page not found/i })).toBeVisible();

    await page.goto('/dev/design-system');
    await expect(page.getByRole('heading', { name: /page not found/i })).toBeVisible();
  });

  test('fails closed on protected portal routes by redirecting to /login', async ({ page }) => {
    for (const protectedPath of [
      '/superadmin/dashboard',
      '/admin/dashboard',
      '/student/dashboard',
    ]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole('heading', { name: /sign in to lms v3/i })).toBeVisible();
    }
  });

  test('supports theme switching and password visibility toggle', async ({ page }) => {
    await page.goto('/login');

    const passInput = page.getByLabel(/^password/i);
    await expect(passInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(passInput).toHaveAttribute('type', 'text');

    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /dark/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });

  for (const vp of VIEWPORTS) {
    test(`has no horizontal overflow on /login at ${vp.width}x${vp.height}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/login');
      await expect(page.getByRole('heading', { name: /sign in to lms v3/i })).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow).toBe(false);
    });
  }
});
