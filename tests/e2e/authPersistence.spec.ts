import { chromium, expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.sig`;
}

async function installFailClosedMocks(
  page: Page,
  options: {
    role: 'Superadmin' | 'admin' | 'teacher' | 'student';
    expiredOnVerify?: boolean;
    failNetworkOnce?: boolean;
  },
) {
  const { role, expiredOnVerify = false, failNetworkOnce = false } = options;
  let verifyAttempts = 0;

  await page.route('https://lms.childinfo.in/lms_v3/**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') {
      await route.fulfill({
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        },
      });
      return;
    }

    const url = req.url();
    if (url.includes('/api/auth/login.php')) {
      const token = makeFakeJwt({
        sub: role === 'Superadmin' ? 1 : role === 'admin' ? 10 : role === 'teacher' ? 20 : 101,
        role,
        exp: Math.floor(Date.now() / 1000) + 3600,
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          token,
          role,
          user: {
            id: role === 'Superadmin' ? 1 : role === 'admin' ? 10 : role === 'teacher' ? 20 : 101,
            name: `${role} User`,
            role,
            school_id: role === 'Superadmin' ? null : 2,
          },
        }),
      });
      return;
    }

    if (url.includes('/api/auth/verify_token.php')) {
      verifyAttempts += 1;
      if (failNetworkOnce && verifyAttempts === 2) {
        await route.abort('failed');
        return;
      }
      if (expiredOnVerify && verifyAttempts >= 2) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Token expired' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, valid: true }),
      });
      return;
    }

    if (url.includes('/api/auth/me.php')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          user: {
            id: role === 'Superadmin' ? 1 : role === 'admin' ? 10 : role === 'teacher' ? 20 : 101,
            name: `${role} User`,
            role,
            school_id: role === 'Superadmin' ? null : 2,
          },
        }),
      });
      return;
    }

    // Minimal safe portal read mocks
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        schools: [],
        classes: [],
        sections: [],
        teachers: [],
        students: [],
        folders: [],
        videos: [],
        requests: [],
        entries: [],
        periods: [],
        enrollments: [],
        groups: [],
        counts: {},
      }),
    });
  });
}

test.describe('AUTH-SESSION-002 Persistent Authentication', () => {
  for (const role of ['Superadmin', 'admin', 'teacher', 'student'] as const) {
    test(`persists ${role} session across page refresh, repeated refresh, and new tab`, async ({
      page,
      context,
    }) => {
      await installFailClosedMocks(page, { role });
      await page.goto('/login');
      await page.getByLabel(/admission id or mobile number/i).fill('9876543210');
      await page.getByLabel(/^password/i).fill('Pass123');
      await page.getByRole('button', { name: /sign in/i }).click();

      const expectedPrefix =
        role === 'Superadmin' ? '/superadmin' : role === 'admin' ? '/admin' : `/${role}`;
      await expect(page).toHaveURL(new RegExp(`${expectedPrefix}/dashboard$`));

      // Verify only JWT is stored in lms_v3_auth_token (no password)
      const storedToken = await page.evaluate(() =>
        window.localStorage.getItem('lms_v3_auth_token'),
      );
      expect(storedToken).toBeTruthy();
      expect(storedToken).not.toContain('Pass123');

      // Refresh & repeated refresh
      await page.reload();
      await expect(page).toHaveURL(new RegExp(`${expectedPrefix}/dashboard$`));
      await page.reload();
      await expect(page).toHaveURL(new RegExp(`${expectedPrefix}/dashboard$`));

      // New tab opens protected page directly
      const tab2 = await context.newPage();
      await installFailClosedMocks(tab2, { role });
      await tab2.goto(`${expectedPrefix}/dashboard`);
      await expect(tab2).toHaveURL(new RegExp(`${expectedPrefix}/dashboard$`));

      // Logout in tab1 synchronizes logout to tab2
      if (role === 'teacher') {
        await page.getByRole('button', { name: /logout|sign out/i }).click();
      } else {
        await page.getByRole('button', { name: 'Open user menu' }).click();
        await page.getByRole('menuitem', { name: /sign out/i }).click();
      }
      await expect(page).toHaveURL(/\/login$/);
      await expect(tab2).toHaveURL(/\/login$/);
    });
  }

  test('preserves session across browser close and reopen using persistent profile', async ({
    baseURL,
  }) => {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lms-auth-persist-'));
    try {
      const ctx1 = await chromium.launchPersistentContext(userDataDir, {
        channel: 'chrome',
        headless: true,
      });
      const page1 = ctx1.pages()[0] ?? (await ctx1.newPage());
      await installFailClosedMocks(page1, { role: 'admin' });
      await page1.goto(`${baseURL}/login`);
      await page1.getByLabel(/admission id or mobile number/i).fill('9876543210');
      await page1.getByLabel(/^password/i).fill('Pass123');
      await page1.getByRole('button', { name: /sign in/i }).click();
      await expect(page1).toHaveURL(/\/admin\/dashboard$/);
      await ctx1.close();

      // Reopen browser with same persistent profile & navigate directly to protected page
      const ctx2 = await chromium.launchPersistentContext(userDataDir, {
        channel: 'chrome',
        headless: true,
      });
      const page2 = ctx2.pages()[0] ?? (await ctx2.newPage());
      await installFailClosedMocks(page2, { role: 'admin' });
      await page2.goto(`${baseURL}/admin/teachers`);
      await expect(page2).toHaveURL(/\/admin\/teachers$/);
      await ctx2.close();
    } finally {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      } catch {
        // Ignore transient Windows file lock on temp Chrome profile directory
      }
    }
  });

  test('handles expired token on refresh and enforces role isolation', async ({ page }) => {
    await installFailClosedMocks(page, { role: 'student', expiredOnVerify: true });
    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('ADM001');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/student\/dashboard$/);

    // Reload when verify_token returns 401 -> redirects to /login?reason=session_expired & clears token
    await page.reload();
    await expect(page).toHaveURL(/\/login\?reason=session_expired$/);
    const tokenAfterExpiry = await page.evaluate(() =>
      window.localStorage.getItem('lms_v3_auth_token'),
    );
    expect(tokenAfterExpiry).toBeNull();
  });

  test('enforces role isolation on direct protected URL after refresh', async ({ page }) => {
    await installFailClosedMocks(page, { role: 'student' });
    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('ADM001');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/student\/dashboard$/);

    await page.goto('/admin/teachers');
    await expect(page).toHaveURL(/\/unauthorized$/);
  });
});
