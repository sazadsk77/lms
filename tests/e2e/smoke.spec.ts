import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
] as const;

function makeMockJwt(expOffsetSeconds = 3600): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({ sub: 1, exp: Math.floor(Date.now() / 1000) + expOffsetSeconds }),
  ).toString('base64url');
  return `${header}.${payload}.mock-sig`;
}

async function mockAuthEndpoints(
  page: Page,
  role: 'Superadmin' | 'admin' | 'student' | 'teacher',
  options?: { chooseRoleFirst?: boolean },
) {
  let calls = 0;
  await page.route('**/lms_v3/api/auth/login.php*', async (route) => {
    calls += 1;
    if (options?.chooseRoleFirst && calls === 1) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          choose_role: true,
          roles: ['admin', 'teacher'],
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        token: makeMockJwt(3600),
        role,
        user: { id: 10, school_id: role === 'Superadmin' ? null : 2, name: `Test ${role}` },
      }),
    });
  });

  await page.route('**/lms_v3/api/auth/verify_token.php*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, valid: true }),
    });
  });

  await page.route('**/lms_v3/api/auth/me.php*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        user: { id: 10, school_id: role === 'Superadmin' ? null : 2, name: `Test ${role}`, role },
      }),
    });
  });

  await page.route('**/lms_v3/school_onboard.php*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ schools: [] }),
    });
  });

  await page.route('**/lms_v3/index.php?action=get_content_groups*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ groups: [] }),
    });
  });
}

test.describe('LMS v3 Phase 02–04 Browser Verification', () => {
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
    }
  });

  test('validates login form and shows server 401 error feedback', async ({ page }) => {
    await page.route('**/lms_v3/api/auth/login.php*', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Invalid credentials.' }),
      });
    });

    await page.goto('/login');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/admission id or mobile number is required/i)).toBeVisible();

    await page.getByLabel(/admission id or mobile number/i).fill('wronguser');
    await page.getByLabel(/^password/i).fill('wrongpass');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByRole('alert')).toContainText('Invalid credentials.');
  });

  test('authenticates Superadmin, Admin, Student, and unsupported Teacher using isolated mocks + logout', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'Superadmin');
    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('super1');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/superadmin\/dashboard$/);

    await page.getByRole('button', { name: 'Open user menu' }).click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await mockAuthEndpoints(page, 'admin', { chooseRoleFirst: true });
    await page.getByLabel(/admission id or mobile number/i).fill('9999999999');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByRole('dialog', { name: /select account role/i })).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);

    await page.getByRole('button', { name: 'Open user menu' }).click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await mockAuthEndpoints(page, 'student');
    await page.getByLabel(/admission id or mobile number/i).fill('ADM01');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/student\/dashboard$/);

    await page.getByRole('button', { name: 'Open user menu' }).click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await mockAuthEndpoints(page, 'teacher');
    await page.getByLabel(/admission id or mobile number/i).fill('T01');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/unsupported-role$/);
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
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow).toBe(false);
    });
  }
});

test.describe('LMS v3 Phase 05 Superadmin Portal Verification', () => {
  test('renders Superadmin dashboard, directory, content groups, context switch, dark mode, and mobile layout', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'Superadmin');

    await page.route('**/lms_v3/school_onboard.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          schools: [
            {
              school_id: 1,
              school_name: 'Horizon Public School',
              shortcode: 'HPS',
              managed_by: 'Dr. Nair',
              mobile_no: '9000000001',
              include_superadmin_content: 1,
            },
          ],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=get_content_groups*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          groups: [
            { id: 'sa', name: 'Master Library', owner: 'Superadmin' },
            {
              id: 's1',
              name: 'Horizon Content',
              school_id: 1,
              school_name: 'Horizon Public School',
            },
          ],
        }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('super1');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/superadmin\/dashboard$/);
    await expect(page.getByRole('heading', { name: /welcome, test superadmin/i })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Horizon Public School' })).toBeVisible();
    await expect(page.getByText('Master Library').first()).toBeVisible();

    await page.getByLabel('School Context').selectOption('1');
    await expect(page.getByRole('cell', { name: 'Horizon Public School' })).toBeVisible();

    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /dark/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.setViewportSize({ width: 360, height: 800 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test('denies student role access to /superadmin/dashboard', async ({ page }) => {
    await mockAuthEndpoints(page, 'student');
    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('ADM01');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/student\/dashboard$/);

    await page.evaluate(() => {
      window.history.pushState({}, '', '/superadmin/dashboard');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByRole('heading', { name: /access denied/i })).toBeVisible();
  });
});
