import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.sig`;
}

async function mockSuperadminApis(page: Page) {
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
        sub: 1,
        role: 'Superadmin',
        exp: Math.floor(Date.now() / 1000) + 3600,
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          token,
          role: 'Superadmin',
          user: { id: 1, name: 'Platform Director', username: '9999999999', role: 'Superadmin' },
        }),
      });
      return;
    }

    if (url.includes('/api/auth/verify_token.php')) {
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
          user: { id: 1, name: 'Platform Director', username: '9999999999', role: 'Superadmin' },
        }),
      });
      return;
    }

    if (url.includes('/school_onboard.php')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          schools: [
            {
              school_id: 2,
              school_name: 'Springfield Public School',
              shortcode: 'SPS',
              managed_by: 'Dr. Kavita Rao',
              mobile_no: '9876543210',
              include_superadmin_content: 1,
            },
            {
              school_id: 3,
              school_name: 'Greenwood Academy',
              shortcode: 'GWA',
              managed_by: 'Mr. Arjun Mehta',
              mobile_no: '9876500011',
              include_superadmin_content: 0,
            },
          ],
          total_schools: 2,
        }),
      });
      return;
    }

    if (url.includes('action=get_content_groups')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          groups: [
            {
              id: 1,
              name: 'Master Library',
              owner: 'Superadmin',
              is_superadmin: true,
              folder_count: 14,
              video_count: 42,
            },
            {
              id: 2,
              school_id: 2,
              owner: 'Springfield Public School',
              folder_count: 8,
              video_count: 19,
            },
          ],
        }),
      });
      return;
    }

    if (url.includes('action=get_tree')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          folders: [
            { folder_id: 10, folder_name: 'Mathematics', owner: 'Superadmin', item_count: 6 },
            { folder_id: 11, folder_name: 'General Science', owner: 'Superadmin', item_count: 4 },
          ],
          videos: [],
        }),
      });
      return;
    }

    if (url.includes('action=list_delete_requests')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true }),
    });
  });
}

test('SUPERADMIN-UI-001: captures Light and Dark mode screenshots and verifies responsive layout', async ({
  page,
}) => {
  await mockSuperadminApis(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await page.getByLabel(/admission id or mobile number/i).fill('9999999999');
  await page.getByLabel(/^password/i).fill('Pass123');
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/superadmin\/dashboard$/);

  const outDir = path.join('docs', 'screenshots', 'superadmin-ui-001');

  const assertNoOverflow = async () => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  };

  // Dashboard Light & Dark
  await expect(page.getByText('Registered Schools').first()).toBeVisible();
  await assertNoOverflow();
  await page.screenshot({ path: path.join(outDir, 'dashboard-light.png'), fullPage: true });
  await page.getByRole('button', { name: /switch theme|toggle theme|dark|light/i }).click();
  await page.screenshot({ path: path.join(outDir, 'dashboard-dark.png'), fullPage: true });

  // Schools Grid Dark & Light
  await page.getByRole('link', { name: 'Schools', exact: true }).click();
  await expect(page).toHaveURL(/\/superadmin\/schools$/);
  await page.getByRole('button', { name: /^grid$/i }).click();
  await expect(page.getByRole('heading', { name: 'Springfield Public School' })).toBeVisible();
  await assertNoOverflow();
  await page.screenshot({ path: path.join(outDir, 'schools-grid-dark.png'), fullPage: true });
  await page.getByRole('button', { name: /switch theme|toggle theme|dark|light/i }).click();
  await page.screenshot({ path: path.join(outDir, 'schools-grid-light.png'), fullPage: true });

  // Master Library Light & Dark
  await page.getByRole('link', { name: 'Master Library', exact: true }).click();
  await expect(page).toHaveURL(/\/superadmin\/library$/);
  await expect(page.getByText('Mathematics')).toBeVisible();
  await assertNoOverflow();
  await page.screenshot({ path: path.join(outDir, 'library-light.png'), fullPage: true });
  await page.getByRole('button', { name: /switch theme|toggle theme|dark|light/i }).click();
  await page.screenshot({ path: path.join(outDir, 'library-dark.png'), fullPage: true });

  // Profile Dark & Light
  await page.getByRole('link', { name: 'Profile' }).click();
  await expect(page).toHaveURL(/\/superadmin\/profile$/);
  await expect(page.getByText('Platform Director').first()).toBeVisible();
  await assertNoOverflow();
  await page.screenshot({ path: path.join(outDir, 'profile-dark.png'), fullPage: true });
  await page.getByRole('button', { name: /switch theme|toggle theme|dark|light/i }).click();
  await page.screenshot({ path: path.join(outDir, 'profile-light.png'), fullPage: true });

  // Mobile 375x812 no horizontal overflow
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/superadmin/dashboard');
  await expect(page.getByText('Registered Schools').first()).toBeVisible();
  await assertNoOverflow();
});
