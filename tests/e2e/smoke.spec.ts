import { expect, test } from '@playwright/test';

test.describe('LMS v3 Phase 02 smoke tests', () => {
  test('renders public login page and navigation error pages', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /sign in to lms v3/i })).toBeVisible();

    await page.goto('/unauthorized');
    await expect(page.getByRole('heading', { name: /access denied/i })).toBeVisible();

    await page.goto('/unsupported-role');
    await expect(page.getByRole('heading', { name: /portal not available/i })).toBeVisible();

    await page.goto('/does-not-exist');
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
});
