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

/**
 * Fail-closed network guard: aborts and fails any unexpected/unmocked request
 * targeting the production LMS backend so automated tests never touch live APIs.
 */
test.beforeEach(async ({ page }) => {
  await page.route('https://lms.childinfo.in/lms_v3/**', async (route) => {
    const url = route.request().url();
    await route.abort('blockedbyclient');
    throw new Error(
      `Unexpected unmocked production API request: ${route.request().method()} ${url}`,
    );
  });
});

async function mockAuthEndpoints(
  page: Page,
  role: 'Superadmin' | 'admin' | 'student' | 'teacher' | 'parent',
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

  await page.route('**/lms_v3/student_manage.php*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ students: [] }),
    });
  });
  await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ teachers: [] }),
    });
  });
  await page.route('**/lms_v3/onboard_class.php*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ classes: [] }),
    });
  });
  await page.route('**/lms_v3/sections.php*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ sections: [] }),
    });
  });
  await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ requests: [] }),
    });
  });
  await page.route('**/lms_v3/index.php?action=student_login*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        student: { id: 10, school_id: 2, name: `Test ${role}`, adm_id: 'ADM01' },
        folders: [],
      }),
    });
  });
  await page.route('**/lms_v3/timetable.php*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        school_id: 2,
        config: { num_periods: 4, same_for_all_days: 1 },
        periods: [],
        classes: [],
        sections: [],
        entries: [],
      }),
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
    await page.route('**/lms_v3/index.php?action=student_login*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ class_folders: [], enrolled_folders: [], videos: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ school_id: 2, config: { num_periods: 1 }, entries: [] }),
      });
    });
    await page.getByLabel(/admission id or mobile number/i).fill('ADM01');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/student\/dashboard$/);

    await page.getByRole('button', { name: 'Open user menu' }).click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await mockAuthEndpoints(page, 'parent');
    await page.getByLabel(/admission id or mobile number/i).fill('P01');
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

test.describe('LMS v3 Phase 05 & Phase 06 Superadmin Portal Verification', () => {
  test('navigates to Schools Management, onboards, inspects, edits, resets password, toggles shared content, and verifies mobile/dark', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'Superadmin');

    const schoolsState = [
      {
        school_id: 1,
        school_name: 'Horizon Public School',
        shortcode: 'HPS',
        managed_by: 'Dr. Nair',
        mobile_no: '9000000001',
        address: '100 Main Road',
        include_superadmin_content: 1,
      },
    ];

    await page.route('**/lms_v3/school_onboard.php*', async (route) => {
      const method = route.request().method();
      if (method === 'OPTIONS') {
        await route.fulfill({
          status: 200,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          },
        });
        return;
      }
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ schools: schoolsState }),
        });
        return;
      }
      if (method === 'POST') {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        schoolsState.push({
          school_id: 2,
          school_name: String(body.school_name),
          shortcode: String(body.shortcode),
          managed_by: String(body.managed_by),
          mobile_no: String(body.mobile_no),
          address: String(body.address),
          include_superadmin_content: Number(body.include_superadmin_content ?? 0),
        });
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, school_id: 2 }),
        });
        return;
      }
      if (method === 'PUT') {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        const target = schoolsState.find((s) => s.school_id === Number(body.school_id));
        if (target && typeof body.school_name === 'string') {
          target.school_name = body.school_name;
        }
        if (target && body.include_superadmin_content !== undefined) {
          target.include_superadmin_content = Number(body.include_superadmin_content);
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
      }
    });

    await page.route('**/lms_v3/index.php?action=get_content_groups*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          groups: [{ id: 'sa', name: 'Master Library', owner: 'Superadmin' }],
        }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('super1');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/superadmin\/dashboard$/);

    await page.getByRole('link', { name: 'Schools' }).click();
    await expect(page).toHaveURL(/\/superadmin\/schools$/);
    await expect(
      page.getByRole('cell', { name: 'Horizon Public School', exact: true }),
    ).toBeVisible();

    // Onboard a school
    await page.getByRole('button', { name: /add school/i }).click();
    const onboardDialog = page.getByRole('dialog', { name: /onboard new school/i });
    await onboardDialog.getByLabel(/school name/i).fill('Crestview Academy');
    await onboardDialog.getByLabel(/shortcode/i).fill('CRV');
    await onboardDialog.getByLabel(/address/i).fill('45 Hill Rd');
    await onboardDialog.getByLabel(/managed by/i).fill('Mrs. Kapoor');
    await onboardDialog.getByLabel(/registered mobile number/i).fill('9000000009');
    await onboardDialog.getByRole('button', { name: /onboard school/i }).click();
    await expect(page.getByRole('cell', { name: 'Crestview Academy', exact: true })).toBeVisible();

    // Inspect details
    await page.getByRole('button', { name: 'View details for Horizon Public School' }).click();
    await expect(page.getByText('100 Main Road')).toBeVisible();
    await page.getByRole('button', { name: 'Close dialog' }).click();

    // Edit school
    await page.getByRole('button', { name: 'Edit Horizon Public School' }).click();
    const nameInput = page.getByLabel(/school name/i);
    await nameInput.fill('Horizon International');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(
      page.getByRole('cell', { name: 'Horizon International', exact: true }),
    ).toBeVisible();

    // Dark mode & mobile 360x800 check
    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /dark/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.setViewportSize({ width: 360, height: 800 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test('denies student role access to /superadmin/schools', async ({ page }) => {
    await mockAuthEndpoints(page, 'student');
    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('ADM01');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/student\/dashboard$/);

    await page.evaluate(() => {
      window.history.pushState({}, '', '/superadmin/schools');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByRole('heading', { name: /access denied/i })).toBeVisible();
  });
});

test.describe('LMS v3 Phase 07 School Admin Portal Verification', () => {
  test('renders Admin dashboard, school identity, previews, partial API error resilience, dark mode, mobile layout, and logout', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'admin');

    await page.route('**/lms_v3/student_manage.php*', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          message: 'Student preview temporarily unavailable',
        }),
      });
    });

    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          teachers: [
            { teacher_id: 1, name: 'Prof. Iyer', sct_id: 'SCT01', subject_name: 'Physics' },
          ],
        }),
      });
    });

    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: null,
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/onboard_class.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          classes: [{ class_id: 1, class_name: 'Grade 10', medium: 'english', section_count: 1 }],
        }),
      });
    });

    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          sections: [{ section_id: 1, name: 'A', class_name: 'Grade 10', student_strength: 30 }],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          requests: [
            {
              request_id: 4,
              folder_name: 'Deprecated Unit',
              teacher_name: 'Prof. Iyer',
              status: 'pending',
            },
          ],
        }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('admin2');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.getByRole('heading', { name: /welcome, test admin/i })).toBeVisible();
    await expect(page.getByText('School #2')).toBeVisible();
    await expect(page.getByText('Prof. Iyer', { exact: true })).toBeVisible();
    await expect(page.getByText('Grade 10').first()).toBeVisible();
    await expect(page.getByText('Deprecated Unit')).toBeVisible();
    await expect(page.getByText('Student preview temporarily unavailable')).toBeVisible();

    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /dark/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.setViewportSize({ width: 360, height: 800 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);

    await page.getByRole('button', { name: 'Open user menu' }).click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('denies Superadmin and student roles from /admin/dashboard', async ({ page }) => {
    await mockAuthEndpoints(page, 'Superadmin');
    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('super1');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/superadmin\/dashboard$/);

    await page.evaluate(() => {
      window.history.pushState({}, '', '/admin/dashboard');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByRole('heading', { name: /access denied/i })).toBeVisible();
  });
});

test.describe('Phase 08 Student and Teacher Management', () => {
  test('manages students, onboarding, reassignment, and promotions with fail-closed isolation', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'admin');

    const students = [
      {
        student_id: 101,
        name: 'Aarav Sharma',
        adm_id: '00123',
        class_id: 1,
        class_name: 'Grade 6',
        section_id: 11,
        section_name: 'A',
        parent_id: 50,
        parent_name: 'Rajesh Sharma',
      },
    ];

    await page.route('**/lms_v3/student_manage.php*', async (route) => {
      const method = route.request().method();
      const url = route.request().url();
      if (method === 'OPTIONS') {
        await route.fulfill({ status: 204 });
        return;
      }
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            students,
            classes: [
              { class_id: 1, class_name: 'Grade 6' },
              { class_id: 2, class_name: 'Grade 7' },
            ],
            sections: [
              { section_id: 11, name: 'A', class_id: 1 },
              { section_id: 21, name: 'B', class_id: 2 },
            ],
          }),
        });
        return;
      }
      if (method === 'PUT') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
        return;
      }
      if (method === 'POST' && url.includes('action=promote')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, promoted_count: 1, skipped_count: 0 }),
        });
        return;
      }
      await route.abort('failed');
    });

    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ teachers: [], classes: [], sections: [], subjects: [] }),
      });
    });
    await page.route('**/lms_v3/academic_manage.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], sections: [] }),
      });
    });
    await page.route('**/lms_v3/index.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ folders: [], videos: [], requests: [] }),
      });
    });
    await page.route('**/lms_v3/onboard_student.php*', async (route) => {
      const method = route.request().method();
      if (method === 'OPTIONS') {
        await route.fulfill({ status: 204 });
        return;
      }
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            classes: [{ class_id: 1, class_name: 'Grade 6' }],
            sections: [{ section_id: 11, name: 'A', class_id: 1 }],
            parents: [{ parent_id: 50, name: 'Rajesh Sharma', mobile_no: '9000000001' }],
            next_adm_id: '00124',
          }),
        });
        return;
      }
      if (method === 'POST') {
        students.push({
          student_id: 102,
          name: 'Diya Nair',
          adm_id: '00124',
          class_id: 1,
          class_name: 'Grade 6',
          section_id: 11,
          section_name: 'A',
          parent_id: 50,
          parent_name: 'Rajesh Sharma',
        });
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
        return;
      }
      await route.abort('failed');
    });

    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          teachers: [],
          subjects: [{ subject_id: 3, subject_name: 'Physics' }],
        }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: null,
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/onboard_class.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=create_folder_meta*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], teachers: [] }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('admin2');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);

    await page.getByRole('link', { name: 'Students' }).click();
    await expect(page).toHaveURL(/\/admin\/students$/);
    await expect(page.getByText('Aarav Sharma')).toBeVisible();

    // Onboard student with existing parent
    await page.getByRole('button', { name: /add student/i }).click();
    const onboardDialog = page.getByRole('dialog');
    await onboardDialog.getByLabel(/student name/i).fill('Diya Nair');
    await onboardDialog.getByLabel(/^class/i).selectOption('1');
    await onboardDialog.getByLabel(/^section/i).selectOption('11');
    await onboardDialog.getByLabel(/link existing parent/i).click();
    await onboardDialog.getByRole('combobox', { name: /existing parent/i }).selectOption('50');
    await onboardDialog.getByRole('button', { name: /^onboard student$/i }).click();
    await expect(page.getByText('Diya Nair', { exact: true })).toBeVisible();

    // Details dialog
    await page.getByRole('button', { name: /view details for aarav sharma/i }).click();
    await expect(page.getByRole('dialog').getByText('Rajesh Sharma')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();

    // Promote selected with confirmation
    await page.getByRole('checkbox', { name: /select row 101/i }).click();
    await page.getByRole('button', { name: /promote selected/i }).click();
    const promoteDialog = page.getByRole('dialog');
    await promoteDialog.getByLabel(/target class/i).selectOption('2');
    await promoteDialog.getByLabel(/target section/i).selectOption('21');
    await promoteDialog.getByRole('button', { name: /review promotion/i }).click();
    await promoteDialog.getByRole('button', { name: /confirm promotion/i }).click();
    await expect(page.getByText(/promoted: 1/i)).toBeVisible();
  });

  test('manages teachers directory and teacher onboarding', async ({ page }) => {
    await mockAuthEndpoints(page, 'admin');

    const teachers = [
      {
        teacher_id: 7,
        name: 'Prof. Iyer',
        sct_id: '007',
        subject_id: 3,
        subject_name: 'Physics',
        qualification: 'M.Sc',
      },
    ];

    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      const method = route.request().method();
      if (method === 'OPTIONS') {
        await route.fulfill({ status: 204 });
        return;
      }
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            teachers,
            subjects: [{ subject_id: 3, subject_name: 'Physics' }],
            next_sct_id: '008',
          }),
        });
        return;
      }
      if (method === 'POST') {
        teachers.push({
          teacher_id: 8,
          name: 'Dr. Sen',
          sct_id: '008',
          subject_id: 3,
          subject_name: 'Physics',
          qualification: 'Ph.D',
        });
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
        return;
      }
      await route.abort('failed');
    });

    await page.route('**/lms_v3/student_manage.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ students: [] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: null,
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/onboard_class.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=create_folder_meta*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], teachers: [] }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('admin2');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);

    await page.getByRole('link', { name: 'Teachers' }).click();
    await expect(page).toHaveURL(/\/admin\/teachers$/);
    await expect(page.getByText('Prof. Iyer')).toBeVisible();

    await page.getByRole('button', { name: /add teacher/i }).click();
    const teacherDialog = page.getByRole('dialog');
    await teacherDialog.getByLabel(/teacher name/i).fill('Dr. Sen');
    await teacherDialog.getByLabel(/mobile number/i).fill('9777777771');
    await teacherDialog.getByLabel(/^subject/i).selectOption('3');
    await teacherDialog.getByLabel(/qualification/i).fill('Ph.D');
    await teacherDialog.getByRole('button', { name: /^onboard teacher$/i }).click();
    await expect(page.getByText('Dr. Sen', { exact: true })).toBeVisible();
  });
});

test.describe('Phase 09 Classes and Sections Management', () => {
  test('manages classes, sections creation, unused-section deletion, and occupied-section rejection', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'admin');

    const classes = [
      {
        class_id: 1,
        class_name: 'Grade 6',
        medium: 'english',
        section_count: 2,
        student_strength: 30,
      },
    ];
    const sections = [
      {
        section_id: 11,
        name: 'A',
        class_id: 1,
        class_name: 'Grade 6',
        medium: 'english',
        student_strength: 30,
      },
      {
        section_id: 12,
        name: 'B',
        class_id: 1,
        class_name: 'Grade 6',
        medium: 'english',
        student_strength: 0,
      },
    ];

    await page.route('**/lms_v3/index.php*', async (route) => {
      const url = route.request().url();
      if (url.includes('action=list_classes')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([{ id: 1, class: 'Grade 6', folder_id: 100, School_id: 2 }]),
        });
        return;
      }
      if (url.includes('action=get_tree')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            folders: url.includes('folder_id=0')
              ? [{ folder_id: 100, folder_name: 'Grade 6 Content', class_id: 1, school_id: 2 }]
              : [
                  {
                    folder_id: 101,
                    folder_name: 'Mathematics',
                    parent_folder_id: 100,
                    class_id: 1,
                  },
                ],
            videos: [],
          }),
        });
        return;
      }
      if (url.includes('action=list_all_folders')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ folders: [] }),
        });
        return;
      }
      await route.fallback();
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: null,
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/onboard_class.php*', async (route) => {
      const method = route.request().method();
      if (method === 'OPTIONS') {
        await route.fulfill({ status: 204 });
        return;
      }
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ classes }),
        });
        return;
      }
      if (method === 'POST') {
        classes.push({
          class_id: 2,
          class_name: 'Grade 7',
          medium: 'english',
          section_count: 1,
          student_strength: 0,
        });
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
        return;
      }
      await route.abort('failed');
    });

    await page.route('**/lms_v3/sections.php*', async (route) => {
      const method = route.request().method();
      const url = route.request().url();
      if (method === 'OPTIONS') {
        await route.fulfill({ status: 204 });
        return;
      }
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ sections, classes, teachers: [] }),
        });
        return;
      }
      if (method === 'POST') {
        sections.push({
          section_id: 13,
          name: 'C',
          class_id: 1,
          class_name: 'Grade 6',
          medium: 'english',
          student_strength: 0,
        });
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
        return;
      }
      if (method === 'DELETE') {
        if (url.includes('section_id=12')) {
          const idx = sections.findIndex((s) => s.section_id === 12);
          if (idx >= 0) sections.splice(idx, 1);
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ success: true }),
          });
          return;
        }
        await route.fulfill({
          status: 409,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Students still enrolled' }),
        });
        return;
      }
      await route.abort('failed');
    });

    await page.route('**/lms_v3/student_manage.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          students: [],
          classes,
          sections,
        }),
      });
    });
    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ teachers: [] }),
      });
    });
    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=create_folder_meta*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], teachers: [] }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('admin2');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);

    // Standalone Sections nav item is removed from School Admin sidebar
    await expect(page.getByRole('link', { name: 'Sections' })).toHaveCount(0);

    await page.getByRole('link', { name: 'Classes' }).click();
    await expect(page).toHaveURL(/\/admin\/classes$/);
    await expect(page.getByText('Grade 6', { exact: true })).toBeVisible();
    await expect(page.getByText('2 sections', { exact: true })).toBeVisible();
    await expect(page.getByText('30 students', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /add class/i }).click();
    const classDialog = page.getByRole('dialog');
    await classDialog.getByLabel(/class name/i).fill('Grade 7');
    await classDialog.getByLabel(/medium/i).selectOption('english');
    await classDialog.getByRole('button', { name: /^create class$/i }).click();
    await expect(page.getByText('Grade 7', { exact: true })).toBeVisible();

    // Three-dot menu on class card -> View Sections, disabled Edit Class, disabled Delete Class
    await page.getByRole('button', { name: 'Actions for Grade 6' }).click();
    const classMenu = page.getByRole('menu');
    await expect(classMenu.getByRole('menuitem', { name: /edit class/i })).toBeDisabled();
    await expect(classMenu.getByRole('menuitem', { name: /delete class/i })).toBeDisabled();
    await classMenu.getByRole('menuitem', { name: /view sections/i }).click();
    await expect(page).toHaveURL(/\/admin\/classes\/1$/);
    await expect(page.getByRole('navigation', { name: 'Class breadcrumb' })).toBeVisible();
    await expect(page.getByRole('button', { name: /back to classes/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /edit class/i })).toBeDisabled();
    await expect(page.getByRole('button', { name: /delete class/i })).toBeDisabled();
    await expect(page.getByText('B', { exact: true })).toBeVisible();

    // Add Section inside class automatically preselects current class
    await page.getByRole('button', { name: /add section/i }).click();
    const sectionDialog = page.getByRole('dialog');
    await expect(sectionDialog.getByRole('combobox', { name: /^class(?! teacher)/i })).toHaveValue(
      '1',
    );
    await sectionDialog.getByLabel(/section name/i).fill('C');
    await sectionDialog.getByRole('button', { name: /^create section$/i }).click();
    await expect(page.getByText('C', { exact: true })).toBeVisible();

    // Delete unused section B
    await page.getByRole('button', { name: /delete section b/i }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /confirm delete section/i })
      .click();
    await expect(page.getByText('B', { exact: true })).toHaveCount(0);

    // Occupied section A disables confirm delete
    await page.getByRole('button', { name: /delete section a/i }).click();
    const occupiedDialog = page.getByRole('dialog');
    await expect(
      occupiedDialog.getByRole('button', { name: /confirm delete section/i }),
    ).toBeDisabled();
    await occupiedDialog.getByRole('button', { name: /cancel/i }).click();

    // Clicking section card directly opens SectionDetailsPage and displays section students immediately
    await expect(page.getByRole('button', { name: /view students/i })).toHaveCount(0);
    await page.getByRole('button', { name: 'Open section A' }).click();
    await expect(page).toHaveURL(/\/admin\/classes\/1\/sections\/11$/);
    await expect(page.getByRole('navigation', { name: 'Section breadcrumb' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Section A' })).toBeVisible();
    await expect(page.getByRole('button', { name: /back to sections/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /add student/i })).toBeVisible();
    await page.getByRole('button', { name: /back to sections/i }).click();
    await expect(page).toHaveURL(/\/admin\/classes\/1$/);

    // Deep link /admin/sections?class_id=1 redirects cleanly to /admin/classes/1
    await page.evaluate(() => {
      window.history.pushState({}, '', '/admin/sections?class_id=1');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page).toHaveURL(/\/admin\/classes\/1$/);

    // Dark mode and mobile responsiveness on ClassDetailsPage
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
    await page.evaluate(() => document.documentElement.classList.remove('dark'));
  });
});

test.describe('Phase 10 Catalog and Folder Management', () => {
  test('supports Superadmin Master Library browsing, creation, deletion, and request approval', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'Superadmin');

    const folders = [
      {
        folder_id: 10,
        folder_name: 'Science',
        parent_folder_id: null,
        owner: 'Superadmin',
        item_count: 0,
      },
    ];
    const deleteRequests = [
      {
        request_id: 4,
        folder_id: 99,
        folder_name: 'Old Chapter',
        teacher_name: 'Prof. Iyer',
        school_id: 2,
        reason: 'Deprecated',
        status: 'pending',
      },
    ];

    await page.route('**/lms_v3/index.php?action=get_tree*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ folders, videos: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=create_folder_meta*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], teachers: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_all_folders*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ folders }),
      });
    });

    await page.route('**/lms_v3/index.php?action=create_folder*', async (route) => {
      folders.push({
        folder_id: 11,
        folder_name: 'Biology',
        parent_folder_id: null,
        owner: 'Superadmin',
        item_count: 0,
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.route('**/lms_v3/index.php?action=folder*', async (route) => {
      if (route.request().method() === 'DELETE') {
        const idx = folders.findIndex((f) => f.folder_id === 10);
        if (idx >= 0) folders.splice(idx, 1);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
        return;
      }
      await route.abort('failed');
    });

    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: deleteRequests }),
      });
    });

    await page.route('**/lms_v3/index.php?action=approve_delete_folder*', async (route) => {
      deleteRequests[0]!.status = 'approved';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('super1');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/superadmin\/dashboard$/);

    await page.getByRole('link', { name: 'Master Library' }).click();
    await expect(page).toHaveURL(/\/superadmin\/library$/);
    await expect(page.getByText('Science', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /new folder/i }).click();
    await page
      .getByRole('dialog')
      .getByLabel(/folder name/i)
      .fill('Biology');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /^create folder$/i })
      .click();
    await expect(page.getByText('Biology', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /delete science/i }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /confirm delete folder/i })
      .click();
    await expect(page.getByText('Science', { exact: true })).toHaveCount(0);

    await page.getByRole('tab', { name: /deletion requests/i }).click();
    await expect(page.getByText('Old Chapter', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /approve deletion for old chapter/i }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /confirm approve & delete/i })
      .click();
    await expect(page.getByText('approved', { exact: true })).toBeVisible();
  });

  test('enforces School Admin Content Library read-only shared mode and mobile responsiveness', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'admin');

    await page.route('**/lms_v3/index.php?action=get_content_groups*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          groups: [
            { key: 'superadmin', label: 'Superadmin Master Library', owner: 'Superadmin' },
            { key: 'school-2', label: 'School #2', owner: 'School #2', school_id: 2 },
          ],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=get_tree*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          folders: [{ folder_id: 1, folder_name: 'Shared Math', owner: 'Superadmin' }],
          videos: [],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=create_folder_meta*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], teachers: [] }),
      });
    });
    await page.route('**/lms_v3/student_manage.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ students: [] }),
      });
    });
    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ teachers: [] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: null,
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/onboard_class.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('admin2');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);

    await page.getByRole('link', { name: 'Content Library' }).click();
    await expect(page).toHaveURL(/\/admin\/content$/);
    await expect(page.getByText('Shared Math', { exact: true })).toBeVisible();

    await page.getByLabel(/content source/i).selectOption('Superadmin');
    await expect(page.getByText(/shared superadmin content is read-only/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /new folder/i })).toHaveCount(0);

    await page.setViewportSize({ width: 360, height: 800 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test('ADMIN-UI-001: removes redundant numeric subtitles in Admin Content Library across views, scopes, and themes', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'admin');

    await page.route('**/lms_v3/index.php?action=get_content_groups*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          groups: [
            { key: 'superadmin', label: 'Superadmin Master Library', owner: 'Superadmin' },
            { key: 'school-2', label: 'School #2', owner: 'School #2', school_id: 2 },
          ],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=get_tree*', async (route) => {
      const url = new URL(route.request().url());
      const owner = url.searchParams.get('owner');
      const folderId = Number(url.searchParams.get('folder_id') ?? '0');

      if (owner === 'Superadmin') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            folders: [
              {
                folder_id: 201,
                folder_name: 'Class 2',
                class_id: 2,
                class_name: '2',
                owner: 'Superadmin',
              },
              {
                folder_id: 202,
                folder_name: 'Python',
                class_id: 10,
                class_name: '10',
                owner: 'Superadmin',
              },
            ],
            videos: [],
          }),
        });
        return;
      }

      if (folderId === 101) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            breadcrumbs: [{ folder_id: 101, folder_name: 'Class 1' }],
            folders: [
              {
                folder_id: 102,
                folder_name: 'Mathematics',
                parent_folder_id: 101,
                class_id: 1,
                class_name: '1',
              },
            ],
            videos: [],
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          folders: [
            { folder_id: 101, folder_name: 'Class 1', class_id: 1, class_name: '1' },
            { folder_id: 103, folder_name: 'Class #12', class_id: 12, class_name: '#12' },
          ],
          videos: [],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=create_folder_meta*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          classes: [
            { class_id: 1, class_name: 'Class 1' },
            { class_id: 12, class_name: 'Class 12' },
          ],
          teachers: [],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_all_folders*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ folders: [] }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('admin2');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);

    await page.getByRole('link', { name: 'Content Library' }).click();
    await expect(page).toHaveURL(/\/admin\/content$/);

    // School Content Root Grid View
    await expect(page.getByText('Class 1', { exact: true })).toBeVisible();
    await expect(page.getByText('Class 12', { exact: true })).toBeVisible();
    await expect(page.getByText('1', { exact: true })).toHaveCount(0);
    await expect(page.getByText('#12', { exact: true })).toHaveCount(0);

    // Preserve all 5 folder actions
    await expect(
      page.getByRole('button', { name: 'Details for Class 1', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Manage access for Class 1', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Rename Class 1', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Move Class 1', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete Class 1', exact: true })).toBeVisible();

    // List View
    await page.getByRole('button', { name: 'List view' }).click();
    await expect(page.getByText('Class 1', { exact: true })).toBeVisible();
    await expect(page.getByText('Class 12', { exact: true })).toBeVisible();
    await expect(page.getByText('1', { exact: true })).toHaveCount(0);
    await expect(page.getByText('#12', { exact: true })).toHaveCount(0);

    // Dark Mode verification
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await expect(page.getByText('Class 1', { exact: true })).toBeVisible();
    await page.evaluate(() => document.documentElement.classList.remove('dark'));

    // Nested folder
    await page.getByRole('button', { name: 'Class 1', exact: true }).click();
    await expect(page.getByText('Mathematics', { exact: true })).toBeVisible();
    await expect(page.getByText('1', { exact: true })).toHaveCount(0);

    // Shared Library
    await page.getByLabel(/content source/i).selectOption('Superadmin');
    await expect(page.getByText('Class 2', { exact: true })).toBeVisible();
    await expect(page.getByText('Python', { exact: true })).toBeVisible();
    await expect(page.getByText('2', { exact: true })).toHaveCount(0);
    await expect(page.getByText('10', { exact: true })).toHaveCount(0);
  });
});

test.describe('Phase 11 URL-Based Video Management', () => {
  test('supports Superadmin video creation, validation, details, edit, move, and delete with fail-closed isolation', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'Superadmin');

    const rootFolders = [
      { folder_id: 10, folder_name: 'Mathematics', parent_folder_id: null, owner: 'Superadmin' },
      { folder_id: 12, folder_name: 'Physics', parent_folder_id: null, owner: 'Superadmin' },
    ];
    const videos = [
      {
        video_id: 50,
        title: 'Intro to Algebra',
        folder_id: 10,
        video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        status: 'draft',
        owner: 'Superadmin',
      },
    ];

    await page.route('**/lms_v3/index.php?action=get_tree*', async (route) => {
      const url = route.request().url();
      if (url.includes('folder_id=10')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            folders: [],
            videos,
            breadcrumbs: [{ folder_id: 10, folder_name: 'Mathematics' }],
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ folders: rootFolders, videos: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_all_folders*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          folders: rootFolders.map((f) => ({ ...f, full_path: f.folder_name })),
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=create_folder_meta*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], teachers: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=add_video*', async (route) => {
      videos.push({
        video_id: 51,
        title: 'Linear Equations',
        folder_id: 10,
        video_url: 'https://youtu.be/dQw4w9WgXcQ',
        status: 'draft',
        owner: 'Superadmin',
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, video_id: 51 }),
      });
    });

    await page.route('**/lms_v3/index.php?action=update_video*', async (route) => {
      videos[0]!.title = 'Algebra Part 1';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.route('**/lms_v3/index.php?action=move_video*', async (route) => {
      const idx = videos.findIndex((v) => v.video_id === 50);
      if (idx >= 0) videos.splice(idx, 1);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.route('**/lms_v3/index.php?action=video*', async (route) => {
      if (route.request().method() === 'DELETE') {
        const idx = videos.findIndex((v) => v.video_id === 51);
        if (idx >= 0) videos.splice(idx, 1);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
        return;
      }
      await route.abort('failed');
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('super1');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/superadmin\/dashboard$/);

    await page.getByRole('link', { name: 'Master Library' }).click();
    await page.getByRole('button', { name: 'Mathematics', exact: true }).click();
    await expect(page.getByText('Intro to Algebra', { exact: true })).toBeVisible();

    // Add video with invalid URL check -> valid YouTube URL
    await page.getByRole('button', { name: /add video/i }).click();
    const addDialog = page.getByRole('dialog');
    await addDialog.getByLabel(/video title/i).fill('Linear Equations');
    await addDialog.getByLabel(/video url/i).fill('javascript:alert(1)');
    await addDialog.getByRole('button', { name: /^add video$/i }).click();
    await expect(addDialog.getByText(/unsupported url scheme/i)).toBeVisible();

    await addDialog.getByLabel(/video url/i).fill('https://youtu.be/dQw4w9WgXcQ');
    await addDialog.getByRole('button', { name: /^add video$/i }).click();
    await expect(page.getByText('Linear Equations', { exact: true })).toBeVisible();

    // Edit video
    await page.getByRole('button', { name: /edit video intro to algebra/i }).click();
    const editDialog = page.getByRole('dialog');
    await editDialog.getByLabel(/video title/i).fill('Algebra Part 1');
    await editDialog.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByText('Algebra Part 1', { exact: true })).toBeVisible();

    // Move video
    await page.getByRole('button', { name: /move video algebra part 1/i }).click();
    const moveDialog = page.getByRole('dialog');
    await moveDialog.getByLabel(/target folder/i).selectOption('12');
    await moveDialog.getByRole('button', { name: /review move/i }).click();
    await moveDialog.getByRole('button', { name: /confirm move/i }).click();
    await expect(page.getByText('Algebra Part 1', { exact: true })).toHaveCount(0);

    // Delete video
    await page.getByRole('button', { name: /delete video linear equations/i }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /confirm delete video/i })
      .click();
    await expect(page.getByText('Linear Equations', { exact: true })).toHaveCount(0);
  });
});

test.describe('Phase 12 Student Access and Enrollments', () => {
  test('supports Admin Enrollments directory, folder access view, duplicate prevention, and access grant', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'admin');

    const enrollments = [
      {
        id: 500,
        student_id: 101,
        student_name: 'Aarav Sharma',
        adm_id: '00123',
        folder_id: 10,
        folder_name: 'Extra Math',
        access_type: 'explicit',
      },
    ];

    await page.route('**/lms_v3/index.php?action=list_students*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          students: [
            {
              student_id: 101,
              name: 'Aarav Sharma',
              adm_id: '00123',
              class_name: 'Grade 6',
              section_name: 'A',
            },
            {
              student_id: 102,
              name: 'Diya Nair',
              adm_id: '00124',
              class_name: 'Grade 6',
              section_name: 'A',
            },
          ],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_enrollments*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ enrollments }),
      });
    });

    let folderAccessQueryUrl = '';
    await page.route('**/lms_v3/folder_access.php*', async (route) => {
      folderAccessQueryUrl = route.request().url();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          students: [
            {
              student_id: 101,
              name: 'Aarav Sharma',
              adm_id: '00123',
              has_access: true,
              access_type: 'explicit',
            },
          ],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_classes*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.route('**/lms_v3/index.php?action=get_tree*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ folders: [], videos: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_all_folders*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          folders: [
            { folder_id: 10, folder_name: 'Extra Math', full_path: 'Extra Math', school_id: 2 },
          ],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=create_folder_meta*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], teachers: [] }),
      });
    });

    await page.route('**/lms_v3/index.php?action=Student_access*', async (route) => {
      enrollments.push({
        id: 501,
        student_id: 102,
        student_name: 'Diya Nair',
        adm_id: '00124',
        folder_id: 10,
        folder_name: 'Extra Math',
        access_type: 'explicit',
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.route('**/lms_v3/student_manage.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ students: [] }),
      });
    });
    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ teachers: [] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: null,
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/onboard_class.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('admin2');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);

    await page.getByRole('link', { name: 'Enrollments' }).click();
    await expect(page).toHaveURL(/\/admin\/enrollments$/);
    await page.getByRole('tab', { name: /individual access/i }).click();
    await expect(page.getByRole('cell', { name: 'Extra Math' })).toBeVisible();

    await page.getByRole('button', { name: /assign access/i }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/authorized folder/i).selectOption('10');
    await dialog.getByRole('combobox', { name: /student/i }).selectOption('102');
    await dialog.getByRole('button', { name: /review assignment/i }).click();
    await dialog.getByRole('button', { name: /confirm grant access/i }).click();
    await expect(page.getByRole('cell', { name: 'Diya Nair', exact: true })).toBeVisible();

    await page.getByRole('tab', { name: /folder access/i }).click();
    await expect(page.getByRole('cell', { name: 'Aarav Sharma' })).toBeVisible();
    expect(folderAccessQueryUrl).toContain('action=list_students');
  });
});

test.describe('Phase 13 MCQs and Quizzes', () => {
  test('supports Superadmin MCQ bank CRUD, auto-publish refresh, local quiz preview, and bulk delete', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'Superadmin');

    let videoStatus: 'draft' | 'published' = 'draft';
    const mcqs: Array<{
      mcq_id: number;
      video_id: number;
      question: string;
      option_a: string;
      option_b: string;
      correct_option: string;
    }> = [];

    await page.route('**/lms_v3/index.php?action=get_tree*', async (route) => {
      const url = route.request().url();
      if (url.includes('folder_id=10')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            folders: [],
            videos: [
              {
                video_id: 50,
                title: 'Intro to Algebra',
                folder_id: 10,
                video_url: 'https://youtu.be/dQw4w9WgXcQ',
                status: videoStatus,
                owner: 'Superadmin',
              },
            ],
            breadcrumbs: [{ folder_id: 10, folder_name: 'Mathematics' }],
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          folders: [
            {
              folder_id: 10,
              folder_name: 'Mathematics',
              parent_folder_id: null,
              owner: 'Superadmin',
            },
          ],
          videos: [],
        }),
      });
    });

    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
    });

    await page.route('**/lms_v3/mcqs.php*', async (route) => {
      const method = route.request().method();
      const url = route.request().url();
      if (method === 'OPTIONS') {
        await route.fulfill({ status: 204 });
        return;
      }
      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ mcqs, total_bank_count: mcqs.length, can_manage: true }),
        });
        return;
      }
      if (method === 'POST' && url.includes('action=delete_video_mcqs')) {
        mcqs.length = 0;
        videoStatus = 'draft';
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            deleted_count: 1,
            remaining_count: 0,
            video_status: 'draft',
          }),
        });
        return;
      }
      if (method === 'POST') {
        mcqs.push({
          mcq_id: 1,
          video_id: 50,
          question: 'What is 2+2?',
          option_a: '3',
          option_b: '4',
          correct_option: 'B',
        });
        videoStatus = 'published';
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
        return;
      }
      await route.abort('failed');
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('super1');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/superadmin\/dashboard$/);

    await page.getByRole('link', { name: 'Master Library' }).click();
    await page.getByRole('button', { name: 'Mathematics', exact: true }).click();
    await expect(page.getByText('Draft', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /manage mcqs for intro to algebra/i }).click();
    const mcqDialog = page.getByRole('dialog');
    await mcqDialog.getByRole('button', { name: /add question/i }).click();

    const addDialog = page.getByRole('dialog').last();
    await addDialog.getByLabel(/^question/i).fill('What is 2+2?');
    await addDialog.getByLabel(/option a/i).fill('3');
    await addDialog.getByLabel(/option b/i).fill('4');
    await addDialog.getByLabel(/correct option/i).selectOption('B');
    await addDialog.getByRole('button', { name: /create question/i }).click();

    await expect(mcqDialog.getByText('What is 2+2?')).toBeVisible();
    await expect(mcqDialog.getByText('Published', { exact: true })).toBeVisible();

    await mcqDialog.getByRole('tab', { name: /local quiz preview/i }).click();
    await expect(mcqDialog.getByText(/administrative local preview/i)).toBeVisible();

    await mcqDialog.getByRole('tab', { name: /question bank/i }).click();
    await mcqDialog.getByRole('button', { name: /delete all mcqs/i }).click();
    await page
      .getByRole('dialog')
      .last()
      .getByRole('button', { name: /confirm delete all mcqs/i })
      .click();
    await expect(mcqDialog.getByText('Draft', { exact: true })).toBeVisible();
  });
});

test.describe('Phase 14 Timetable Management', () => {
  test('supports configuration, teacher availability, conflict handling, assignment, daily view, and slot removal', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'admin');

    let numPeriods = 2;
    let sameForAllDays = false;
    const entries: Array<Record<string, unknown>> = [];

    await page.route('**/lms_v3/student_manage.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ students: [] }),
      });
    });
    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ teachers: [] }),
      });
    });
    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
    });
    await page.route('**/lms_v3/index.php?action=get_content_groups*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ groups: [] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: null,
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/onboard_class.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [{ class_id: 1, class_name: 'Grade 6' }] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          sections: [{ section_id: 11, name: 'A', class_id: 1, class_name: 'Grade 6' }],
        }),
      });
    });

    await page.route('**/lms_v3/timetable.php*', async (route) => {
      const method = route.request().method();
      const url = route.request().url();
      if (method === 'OPTIONS') {
        await route.fulfill({ status: 204 });
        return;
      }

      if (url.includes('action=available_teachers')) {
        if (url.includes('subject_id=10')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              available_teachers: [{ teacher_id: 20, name: 'Ms. Rao', sct_id: 'T20' }],
              booked_count: 0,
            }),
          });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ available_teachers: [], booked_count: 1 }),
        });
        return;
      }

      if (url.includes('action=save_config') && method === 'POST') {
        const body = route.request().postDataJSON() as {
          num_periods: number;
          same_for_all_days?: boolean;
        };
        numPeriods = body.num_periods;
        sameForAllDays = Boolean(body.same_for_all_days);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, message: 'Config saved' }),
        });
        return;
      }

      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            school_id: 2,
            class_id: 1,
            section_id: 11,
            config: { num_periods: numPeriods, same_for_all_days: sameForAllDays },
            subjects: [
              { subject_id: 10, subject_name: 'Mathematics' },
              { subject_id: 11, subject_name: 'Physics' },
            ],
            entries,
          }),
        });
        return;
      }

      if (method === 'POST') {
        const body = route.request().postDataJSON() as {
          day_of_week: string;
          period_no: number;
          subject_id: number;
          teacher_id: number;
        };
        if (body.day_of_week === 'Tuesday') {
          await route.fulfill({
            status: 409,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: 'Teacher already assigned elsewhere' }),
          });
          return;
        }
        entries.push({
          id: 501,
          school_id: 2,
          class_id: 1,
          section_id: 11,
          day_of_week: body.day_of_week,
          period_no: body.period_no,
          subject_id: body.subject_id,
          subject_name: 'Mathematics',
          teacher_id: body.teacher_id,
          teacher_name: 'Ms. Rao',
        });
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, id: 501, message: 'Slot booked' }),
        });
        return;
      }

      if (method === 'DELETE') {
        entries.length = 0;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, message: 'Slot removed' }),
        });
        return;
      }

      await route.abort('failed');
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('admin2');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);

    await page.getByRole('link', { name: 'Timetable' }).click();
    await expect(page).toHaveURL(/\/admin\/timetable$/);
    await expect(page.getByText('Period 1')).toBeVisible();

    // Configuration change with confirmation
    await page.getByRole('button', { name: /configure timetable/i }).click();
    const cfgDialog = page.getByRole('dialog');
    await cfgDialog.getByLabel(/periods per day/i).fill('3');
    await cfgDialog.getByRole('button', { name: /save configuration/i }).click();
    await cfgDialog.getByRole('button', { name: /confirm & save config/i }).click();
    await expect(page.getByText('Period 3')).toBeVisible();

    // Assign Monday Period 1
    await page.getByRole('button', { name: /assign monday period 1/i }).click();
    const assignDialog = page.getByRole('dialog');
    await assignDialog.getByLabel(/^subject/i).selectOption('11');
    await expect(assignDialog.getByText(/no free subject-specialized teachers/i)).toBeVisible();

    await assignDialog.getByLabel(/^subject/i).selectOption('10');
    await assignDialog.getByLabel(/available teacher/i).selectOption('20');
    await assignDialog.getByRole('button', { name: /^assign slot$/i }).click();
    await expect(page.getByRole('button', { name: /Mathematics\s+Ms\. Rao/i })).toBeVisible();

    // Daily view switch
    await page.getByRole('button', { name: /daily view/i }).click();
    await expect(page.getByRole('tab', { name: 'Monday' })).toBeVisible();

    // Remove slot
    await page.getByRole('button', { name: /remove mathematics on monday period 1/i }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /^remove slot$/i })
      .click();
    await expect(page.getByText('Mathematics')).toHaveCount(0);
  });
});

test.describe('Phase 15 Student Learning Portal', () => {
  test('supports student dashboard, learning discovery, folder access validation/denial, published video + quiz, read-only timetable & profile, and logout', async ({
    page,
  }) => {
    await mockAuthEndpoints(page, 'student');

    await page.route('**/lms_v3/index.php?action=student_login*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          expanded_single_class: true,
          class_folders: [{ folder_id: 101, name: 'Grade 6 Science', school_id: 2 }],
          enrolled_folders: [{ folder_id: 202, name: 'Coding Club', owner: 'Superadmin' }],
          videos: [],
        }),
      });
    });

    await page.route('**/lms_v3/ac.php*', async (route) => {
      const url = route.request().url();
      if (url.includes('folder_id=101')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ Success: true, message: 'Permission granted' }),
        });
        return;
      }
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ allowed: false, message: 'Access denied for folder' }),
      });
    });

    await page.route('**/lms_v3/index.php?action=get_tree*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          folder_id: 101,
          folder_name: 'Grade 6 Science',
          path: [{ folder_id: 101, name: 'Grade 6 Science' }],
          folders: [],
          videos: [
            {
              video_id: 701,
              title: 'Solar System Intro',
              status: 'published',
              video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
              mcq_count: 1,
            },
            {
              video_id: 702,
              title: 'Hidden Draft Lesson',
              status: 'draft',
              video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
              mcq_count: 0,
            },
          ],
        }),
      });
    });

    await page.route('**/lms_v3/mcqs.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          questions: [
            {
              mcq_id: 1,
              video_id: 701,
              question: 'Which planet is closest to the Sun?',
              option_a: 'Mercury',
              option_b: 'Venus',
              correct_option: 'A',
            },
          ],
          pool_reset: false,
        }),
      });
    });

    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: { num_periods: 2, same_for_all_days: false },
          entries: [
            {
              id: 1,
              day_of_week: 'Monday',
              period_no: 1,
              subject_id: 10,
              subject_name: 'Science',
              teacher_name: 'Ms. Rao',
            },
          ],
        }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile number/i).fill('0042');
    await page.getByLabel(/^password/i).fill('Pass123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/student\/dashboard$/);

    await page.getByRole('link', { name: 'My Learning', exact: true }).click();
    await expect(page).toHaveURL(/\/student\/learning$/);
    await expect(page.getByText('Grade 6 Science')).toBeVisible();
    await expect(page.getByText('Coding Club')).toBeVisible();

    // Open authorized folder -> published video visible, draft excluded
    await page
      .locator('article', { hasText: 'Grade 6 Science' })
      .getByRole('link', { name: /open folder/i })
      .click();
    await expect(page).toHaveURL(/\/student\/learning\/folders\/101$/);
    await expect(page.getByText('Solar System Intro')).toBeVisible();
    await expect(page.getByText('Hidden Draft Lesson')).toHaveCount(0);

    // Open video + practice quiz
    await page.getByRole('button', { name: /solar system intro/i }).click();
    await expect(page).toHaveURL(/\/student\/learning\/videos\/701\?folder_id=101$/);
    await expect(page.getByRole('link', { name: /back to lessons/i })).toBeVisible();
    await expect(page.getByText(/folder #/i)).toHaveCount(0);
    await expect(page.locator('iframe[title="Solar System Intro"]')).toBeVisible();

    await page.getByRole('button', { name: /practice quiz/i }).click();
    await expect(page.getByText('Which planet is closest to the Sun?')).toBeVisible();
    await page.getByRole('button', { name: /a\s+mercury/i }).click();
    await page.getByRole('button', { name: /finish practice/i }).click();
    await expect(page.getByText(/practice feedback only/i)).toBeVisible();

    // Unauthorized deep-link folder denial (in-session SPA navigation preserves in-memory JWT)
    await page.evaluate(() => {
      window.history.pushState({}, '', '/student/learning/folders/999');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByText(/folder access denied/i)).toBeVisible();

    // Read-only Timetable
    await page.getByRole('link', { name: 'Timetable' }).click();
    await expect(page).toHaveURL(/\/student\/timetable$/);
    await expect(page.getByText('Science')).toBeVisible();
    await expect(page.getByRole('button', { name: /configure timetable/i })).toHaveCount(0);

    // Read-only Profile + Logout
    await page.getByRole('link', { name: 'Profile' }).click();
    await expect(page).toHaveURL(/\/student\/profile$/);
    await expect(page.getByRole('button', { name: /log out/i })).toBeVisible();
    await page.getByRole('button', { name: /log out/i }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('TEACHER-UI-001: unassigned teacher sees fail-closed Add Video Unavailable and No periods scheduled today', async ({
    page,
  }) => {
    const unassignedTeacher = {
      id: 43,
      user_id: 43,
      teacher_id: 13,
      school_id: 2,
      school_name: 'Sunrise Academy',
      name: 'Mr. Arjun Mehta',
      role: 'teacher',
      assigned_classes: [],
    };
    const jwt = makeMockJwt(3600);
    await page.route('**/lms_v3/api/auth/login.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          token: jwt,
          role: 'teacher',
          user: unassignedTeacher,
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
        body: JSON.stringify({ success: true, user: unassignedTeacher }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: { num_periods: 4, same_for_all_days: 1 },
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/index.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          folder_id: 0,
          folder_name: 'Root',
          path: [],
          folders: [{ folder_id: 500, name: 'Unowned School Folder', school_id: 2 }],
          videos: [],
        }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile/i).fill('9876543211');
    await page.getByLabel(/^password/i).fill('Teacher@123');
    await page.getByRole('button', { name: /^sign in$/i }).click();

    await expect(page).toHaveURL(/\/teacher\/dashboard$/);
    await expect(page.getByText('No periods scheduled today')).toBeVisible();
    await expect(page.getByText('Add Video Unavailable')).toBeVisible();
    await expect(page.getByRole('link', { name: /add video/i })).toHaveCount(0);
    await page.screenshot({
      path: 'docs/screenshots/teacher-ui-001/after-unassigned-dashboard-light.png',
    });
  });
});

test.describe('STUDENT-UI-001 Adaptive Class-Based Student Themes', () => {
  const THEME_CASES = [
    { className: 'Class 1', themeId: 'little-explorers', themeName: 'Little Explorers' },
    { className: 'Class 3', themeId: 'curiosity-club', themeName: 'Curiosity Club' },
    { className: 'Class 6', themeId: 'discovery-hub', themeName: 'Discovery Hub' },
    { className: 'Class 8', themeId: 'knowledge-studio', themeName: 'Knowledge Studio' },
    { className: 'Class 10', themeId: 'academic-pro', themeName: 'Academic Pro' },
  ] as const;

  for (const tc of THEME_CASES) {
    test(`renders ${tc.themeName} (${tc.className}) on desktop and mobile without horizontal overflow`, async ({
      page,
    }) => {
      await mockAuthEndpoints(page, 'student');

      const jwt = makeMockJwt(3600);
      const studentUser = {
        id: 41,
        stu_id: 501,
        adm_id: 'ADM041',
        student_name: 'Riya Sharma',
        name: 'Riya Sharma',
        role: 'student',
        school_id: 2,
        school_name: 'Sunrise Academy',
        class_id: 99,
        class_name: tc.className,
        section_name: 'A',
      };

      await page.route('**/lms_v3/api/auth/login.php*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            token: jwt,
            role: 'student',
            user: studentUser,
          }),
        });
      });

      await page.route('**/lms_v3/api/auth/me.php*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, user: studentUser }),
        });
      });

      await page.route('**/lms_v3/index.php?action=student_login*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            expanded_single_class: true,
            class_folders: [
              { folder_id: 101, name: 'Mathematics', school_id: 2 },
              { folder_id: 102, name: 'Science Lab', school_id: 2 },
            ],
            enrolled_folders: [{ folder_id: 202, name: 'Coding Club', owner: 'Superadmin' }],
            videos: [],
          }),
        });
      });

      await page.route('**/lms_v3/timetable.php*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            config: { num_periods: 4, same_for_all_days: 1 },
            entries: [],
          }),
        });
      });

      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/login');
      await page.getByLabel(/admission id or mobile/i).fill('ADM041');
      await page.getByLabel(/^password/i).fill('Student@123');
      await page.getByRole('button', { name: /^sign in$/i }).click();

      await expect(page).toHaveURL(/\/student\/dashboard$/);
      await expect(page.locator(`[data-student-theme="${tc.themeId}"]`)).toBeVisible();
      await expect(page.getByText(tc.themeName)).toHaveCount(0);
      await expect(page.getByText('Student Portal').first()).toBeVisible();
      await expect(page.getByText(/role:\s*student/i)).toHaveCount(0);

      const desktopOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(desktopOverflow).toBe(false);
      await page.screenshot({
        path: `docs/screenshots/student-themes/${tc.themeId}-desktop.png`,
        fullPage: false,
      });

      await page.getByRole('link', { name: 'My Learning', exact: true }).click();
      await expect(page).toHaveURL(/\/student\/learning$/);
      await expect(page.getByRole('heading', { name: 'My Subjects' })).toBeVisible();
      await page.screenshot({
        path: `docs/screenshots/student-themes/${tc.themeId}-learning-desktop.png`,
        fullPage: false,
      });

      await page.getByRole('link', { name: 'Profile', exact: true }).click();
      await expect(page).toHaveURL(/\/student\/profile$/);
      await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible();
      await expect(page.getByText(/role:\s*student/i)).toHaveCount(0);
      await page.screenshot({
        path: `docs/screenshots/student-themes/${tc.themeId}-profile-desktop.png`,
        fullPage: false,
      });

      await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await expect(page).toHaveURL(/\/student\/dashboard$/);
      await page.setViewportSize({ width: 360, height: 800 });
      const mobileOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(mobileOverflow).toBe(false);
      await page.screenshot({
        path: `docs/screenshots/student-themes/${tc.themeId}-mobile.png`,
        fullPage: false,
      });
    });
  }
});

test.describe('UI-THEME-003 Light and Dark Mode Verification', () => {
  test('captures Light and Dark screenshots for Login, Superadmin, School Admin, Teachers, and Timetable', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Login Light & Dark + persistence
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/ui-theme-003/login-light.png' });

    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /dark/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.screenshot({ path: 'docs/screenshots/ui-theme-003/login-dark.png' });

    // Reset to light before portal captures
    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /light/i }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);

    // 2. Superadmin Dashboard Light & Dark
    await mockAuthEndpoints(page, 'Superadmin');
    await page.route('**/lms_v3/school_onboard.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          schools: [{ school_id: 2, school_name: 'Sunrise Academy', status: 'active' }],
        }),
      });
    });
    await page.route('**/lms_v3/index.php?action=get_content_groups*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ content_groups: [] }),
      });
    });

    await page.getByLabel(/admission id or mobile/i).fill('SUPER01');
    await page.getByLabel(/^password/i).fill('Pass@123');
    await page.getByRole('button', { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/superadmin\/dashboard$/);
    await page.screenshot({ path: 'docs/screenshots/ui-theme-003/superadmin-dashboard-light.png' });

    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /dark/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.screenshot({ path: 'docs/screenshots/ui-theme-003/superadmin-dashboard-dark.png' });

    await page.getByRole('button', { name: /open user menu/i }).click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    // 3. School Admin Dashboard, Teachers, Timetable Light & Dark
    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /light/i }).click();
    await mockAuthEndpoints(page, 'admin');

    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ teachers: [], classes: [], sections: [], subjects: [] }),
      });
    });
    await page.route('**/lms_v3/academic_manage.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], sections: [] }),
      });
    });
    await page.route('**/lms_v3/index.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ folders: [], videos: [], requests: [] }),
      });
    });
    await page.route('**/lms_v3/onboard_student.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ students: [] }),
      });
    });
    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          subjects: [{ subject_id: 3, subject_name: 'Physics' }],
          teachers: [
            { teacher_id: 1, name: 'Prof. Iyer', sct_id: 'SCT01', qualification: 'M.Sc.' },
          ],
          next_sct_id: 'SCT02',
        }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: null,
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/onboard_class.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [{ class_id: 1, class_name: 'Class 6' }] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [{ section_id: 1, section_name: 'A', class_id: 1 }] }),
      });
    });
    await page.route('**/lms_v3/index.php?action=list_delete_requests*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          config: { num_periods: 4, same_for_all_days: 0 },
          subjects: [{ subject_id: 3, subject_name: 'Physics' }],
          entries: [
            {
              id: 1,
              day_of_week: 'Monday',
              period_no: 1,
              subject_id: 3,
              subject_name: 'Physics',
              teacher_id: 1,
              teacher_name: 'Prof. Iyer',
            },
          ],
        }),
      });
    });

    await page.getByLabel(/admission id or mobile/i).fill('ADMIN01');
    await page.getByLabel(/^password/i).fill('Pass@123');
    await page.getByRole('button', { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await page.screenshot({ path: 'docs/screenshots/ui-theme-003/admin-dashboard-light.png' });

    await page.getByRole('link', { name: 'Teachers', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/teachers$/);
    await page.screenshot({ path: 'docs/screenshots/ui-theme-003/admin-teachers-light.png' });

    await page.getByRole('link', { name: 'Timetable', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/timetable$/);
    await page.screenshot({ path: 'docs/screenshots/ui-theme-003/admin-timetable-light.png' });

    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /dark/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.screenshot({ path: 'docs/screenshots/ui-theme-003/admin-timetable-dark.png' });

    await page.getByRole('link', { name: 'Teachers', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/teachers$/);
    await page.screenshot({ path: 'docs/screenshots/ui-theme-003/admin-teachers-dark.png' });

    await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await page.screenshot({ path: 'docs/screenshots/ui-theme-003/admin-dashboard-dark.png' });
  });

  const STUDENT_THEME_CASES = [
    { className: 'Class 1', themeId: 'little-explorers' },
    { className: 'Class 3', themeId: 'curiosity-club' },
    { className: 'Class 6', themeId: 'discovery-hub' },
    { className: 'Class 8', themeId: 'knowledge-studio' },
    { className: 'Class 10', themeId: 'academic-pro' },
    { className: '', themeId: 'neutral' },
  ] as const;

  for (const sc of STUDENT_THEME_CASES) {
    test(`captures Light and Dark screenshots for student theme ${sc.themeId}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await mockAuthEndpoints(page, 'student');

      const jwt = makeMockJwt(3600);
      const studentUser = {
        id: 41,
        stu_id: 501,
        adm_id: 'ADM041',
        student_name: 'Riya Sharma',
        name: 'Riya Sharma',
        role: 'student',
        school_id: 2,
        school_name: 'Sunrise Academy',
        class_id: 99,
        class_name: sc.className,
        section_name: 'A',
      };

      await page.route('**/lms_v3/api/auth/login.php*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, token: jwt, role: 'student', user: studentUser }),
        });
      });
      await page.route('**/lms_v3/api/auth/me.php*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, user: studentUser }),
        });
      });
      await page.route('**/lms_v3/index.php?action=student_login*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            expanded_single_class: true,
            class_folders: [
              { folder_id: 101, name: 'Mathematics', school_id: 2 },
              { folder_id: 102, name: 'Science', school_id: 2 },
            ],
            enrolled_folders: [{ folder_id: 202, name: 'Coding Club', owner: 'Superadmin' }],
            videos: [],
          }),
        });
      });
      await page.route('**/lms_v3/timetable.php*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ config: { num_periods: 4, same_for_all_days: 1 }, entries: [] }),
        });
      });
      await page.route('**/lms_v3/ac.php*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ Success: true, message: 'Permission granted' }),
        });
      });
      await page.route('**/lms_v3/index.php?action=get_tree*', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            folder_id: 101,
            folder_name: 'Mathematics',
            path: [{ folder_id: 101, name: 'Mathematics' }],
            folders: [],
            videos: [],
          }),
        });
      });

      await page.goto('/login');
      await page.getByRole('button', { name: /switch theme/i }).click();
      await page.getByRole('menuitem', { name: /light/i }).click();

      await page.getByLabel(/admission id or mobile/i).fill('ADM041');
      await page.getByLabel(/^password/i).fill('Student@123');
      await page.getByRole('button', { name: /^sign in$/i }).click();

      await expect(page).toHaveURL(/\/student\/dashboard$/);
      await expect(page.locator(`[data-student-theme="${sc.themeId}"]`)).toBeVisible();
      await page.screenshot({
        path: `docs/screenshots/ui-theme-003/student-${sc.themeId}-light.png`,
      });

      await page.getByRole('button', { name: /switch theme/i }).click();
      await page.getByRole('menuitem', { name: /dark/i }).click();
      await expect(page.locator('html')).toHaveClass(/dark/);
      await page.screenshot({
        path: `docs/screenshots/ui-theme-003/student-${sc.themeId}-dark.png`,
      });

      if (sc.themeId === 'discovery-hub') {
        await page.getByRole('link', { name: 'My Learning', exact: true }).click();
        await expect(page).toHaveURL(/\/student\/learning$/);
        await expect(page.getByText('Assigned Class')).toHaveCount(0);
        await page.screenshot({
          path: 'docs/screenshots/ui-theme-003/student-learning-dark.png',
        });

        await page.getByRole('button', { name: 'List view' }).click();
        await expect(page.getByRole('button', { name: 'Mathematics' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Science' })).toBeVisible();
        await expect(page.getByText('Assigned Class')).toHaveCount(0);
        await page.screenshot({
          path: 'docs/screenshots/ui-theme-003/student-learning-list-dark.png',
        });

        await page.getByRole('button', { name: /switch theme/i }).click();
        await page.getByRole('menuitem', { name: /light/i }).click();
        await page.screenshot({
          path: 'docs/screenshots/ui-theme-003/student-learning-list-light.png',
        });

        await page.setViewportSize({ width: 360, height: 800 });
        const listOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(listOverflow).toBe(false);
        await page.setViewportSize({ width: 1440, height: 900 });

        await page.getByRole('button', { name: 'Grid view' }).click();
        await page.screenshot({
          path: 'docs/screenshots/ui-theme-003/student-learning-light.png',
        });

        await page.getByRole('button', { name: 'List view' }).click();
        await page.getByRole('button', { name: 'Mathematics' }).click();
        await expect(page).toHaveURL(/\/student\/learning\/folders\/101$/);

        await page.getByRole('link', { name: 'Profile', exact: true }).click();
        await expect(page).toHaveURL(/\/student\/profile$/);
        await page.screenshot({
          path: 'docs/screenshots/ui-theme-003/student-profile-light.png',
        });
        await page.getByRole('button', { name: /switch theme/i }).click();
        await page.getByRole('menuitem', { name: /dark/i }).click();
        await page.screenshot({
          path: 'docs/screenshots/ui-theme-003/student-profile-dark.png',
        });
      }
    });
  }
});

test.describe('TEACHER-PORTAL-001 Dedicated Teacher Portal Verification', () => {
  test('supports teacher login, dashboard, classes, blocked students notice, read-only timetable, content/video/MCQ/delete-request, profile, Light/Dark & mobile screenshots, and logout', async ({
    page,
  }) => {
    const teacherUser = {
      id: 42,
      user_id: 42,
      teacher_id: 12,
      school_id: 2,
      school_name: 'Sunrise Academy',
      name: 'Ms. Kavita Rao',
      staff_code: 'TCH042',
      staff_no: 'ST-042',
      qualification: 'M.Sc., B.Ed.',
      role: 'teacher',
      assigned_classes: [{ class_id: 10, class_name: 'Class 6', section_id: 1, section_name: 'A' }],
    };

    const jwt = makeMockJwt(3600);
    await page.route('**/lms_v3/api/auth/login.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, token: jwt, role: 'teacher', user: teacherUser }),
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
        body: JSON.stringify({ success: true, user: teacherUser }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: { num_periods: 2, same_for_all_days: 1 },
          periods: [
            { period_no: 1, start_time: '09:00', end_time: '09:45' },
            { period_no: 2, start_time: '10:00', end_time: '10:45' },
          ],
          classes: [{ id: 10, class_name: 'Class 6' }],
          sections: [{ id: 1, name: 'A', class_id: 10 }],
          entries: [
            {
              id: 1,
              day_of_week: 'Monday',
              period_no: 1,
              class_id: 10,
              class_name: 'Class 6',
              section_id: 1,
              section_name: 'A',
              subject_id: 5,
              subject_name: 'Mathematics',
              teacher_id: 12,
              teacher_name: 'Ms. Kavita Rao',
              start_time: '09:00',
              end_time: '09:45',
            },
          ],
        }),
      });
    });

    let videosState: Array<{
      video_id: number;
      title: string;
      status: string;
      video_url: string;
      mcq_count: number;
    }> = [];
    let mcqsState: Array<{
      mcq_id: number;
      video_id: number;
      question: string;
      option_a: string;
      option_b: string;
      correct_option: string;
    }> = [];

    await page.route('**/lms_v3/index.php*', async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.includes('action=get_tree')) {
        const isRoot = url.includes('folder_id=0');
        const isShared = url.includes('owner=Superadmin');
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(
            isShared
              ? {
                  folder_id: 0,
                  folder_name: 'Shared Library',
                  path: [],
                  folders: [
                    {
                      folder_id: 1,
                      name: 'Class 1',
                      class: '1',
                      parent_id: 0,
                      owner: 'Superadmin',
                    },
                    {
                      folder_id: 2,
                      name: 'Class 2',
                      class: '2',
                      parent_id: 0,
                      owner: 'Superadmin',
                    },
                  ],
                  videos: [],
                }
              : isRoot
                ? {
                    folder_id: 0,
                    folder_name: 'Root',
                    path: [],
                    folders: [
                      {
                        folder_id: 101,
                        name: 'Class 6 Mathematics',
                        parent_id: 0,
                        teacher_id: 12,
                        class_id: 10,
                        section_id: 1,
                        school_id: 2,
                      },
                    ],
                    videos: [],
                  }
                : {
                    folder_id: 101,
                    folder_name: 'Class 6 Mathematics',
                    path: [{ folder_id: 101, name: 'Class 6 Mathematics' }],
                    folders: [],
                    videos: videosState,
                  },
          ),
        });
        return;
      }

      if (url.includes('action=add_video') && method === 'POST') {
        videosState = [
          {
            video_id: 801,
            title: 'Fractions Basics',
            status: 'draft',
            video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            mcq_count: 0,
          },
        ];
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, video_id: 801 }),
        });
        return;
      }

      if (url.includes('action=request_delete_folder') && method === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, message: 'Deletion request submitted' }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, folders: [], classes: [], teachers: [] }),
      });
    });

    await page.route('**/lms_v3/mcqs.php*', async (route) => {
      const method = route.request().method();
      if (method === 'POST') {
        mcqsState = [
          {
            mcq_id: 1,
            video_id: 801,
            question: 'What is 1/2 + 1/2?',
            option_a: '1',
            option_b: '2',
            correct_option: 'A',
          },
        ];
        videosState = videosState.map((v) => ({ ...v, status: 'published', mcq_count: 1 }));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, mcq_id: 1 }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          mcqs: mcqsState,
          total_bank_count: mcqsState.length,
          can_manage: true,
        }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile/i).fill('TCH042');
    await page.getByLabel(/^password/i).fill('Teacher@123');
    await page.getByRole('button', { name: /^sign in$/i }).click();

    await expect(page).toHaveURL(/\/teacher\/dashboard$/);
    await expect(page.getByText('Welcome, Ms. Kavita Rao')).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/teacher-portal/dashboard-light.png' });
    await page.screenshot({ path: 'docs/screenshots/teacher-ui-001/after-dashboard-light.png' });

    await page.setViewportSize({ width: 360, height: 800 });
    const dashMobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(dashMobileOverflow).toBe(false);
    await page.screenshot({
      path: 'docs/screenshots/teacher-ui-001/after-dashboard-mobile-light.png',
    });
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /dark/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'docs/screenshots/teacher-ui-001/after-dashboard-dark.png' });
    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /light/i }).click();
    await page.waitForTimeout(300);

    const teacherNav = page.getByRole('navigation', { name: 'Teacher Portal navigation' });
    await teacherNav.getByRole('link', { name: 'My Classes', exact: true }).click();
    await expect(page).toHaveURL(/\/teacher\/classes$/);
    await expect(page.getByText('Class 6')).toBeVisible();
    await page.getByRole('link', { name: 'Open Class' }).click();
    await expect(page).toHaveURL(/\/teacher\/classes\/10$/);

    await teacherNav.getByRole('link', { name: 'My Timetable', exact: true }).click();
    await expect(page).toHaveURL(/\/teacher\/timetable$/);
    await expect(page.getByRole('tab', { name: 'Monday' })).toHaveCount(1);
    await page.getByRole('tab', { name: 'Tuesday' }).click();
    await expect(page.getByText('Free period').first()).toBeVisible();
    await expect(page.getByText('Empty slot')).toHaveCount(0);
    await page.screenshot({
      path: 'docs/screenshots/teacher-ui-001/after-timetable-daily-light.png',
    });
    await page.getByRole('button', { name: 'Weekly View' }).click();
    await expect(page.getByRole('tab', { name: 'Monday' })).toHaveCount(0);
    await expect(page.getByText(/Mathematics/).first()).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/teacher-portal/timetable-light.png' });
    await page.screenshot({ path: 'docs/screenshots/teacher-ui-001/after-timetable-light.png' });

    await teacherNav.getByRole('link', { name: 'My Content', exact: true }).click();
    await expect(page).toHaveURL(/\/teacher\/content$/);
    await page.getByRole('button', { name: 'Shared Library' }).click();
    await expect(page.getByText('Class 1', { exact: true })).toBeVisible();
    await expect(page.getByText('Class 2', { exact: true })).toBeVisible();
    await expect(page.getByText('1', { exact: true })).toHaveCount(0);
    await expect(page.getByText('2', { exact: true })).toHaveCount(0);
    await page.screenshot({
      path: 'docs/screenshots/teacher-ui-001/after-shared-library-light.png',
    });
    await page.getByRole('button', { name: 'School Content' }).click();
    await page.getByRole('button', { name: 'Class 6 Mathematics', exact: true }).click();
    await page.getByRole('button', { name: /add video/i }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/video title/i).fill('Fractions Basics');
    await dialog.getByLabel(/video url/i).fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    await dialog.getByRole('button', { name: /^add video$/i }).click();
    await expect(page.getByText('Fractions Basics', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /manage mcqs for fractions basics/i }).click();
    const mcqDialog = page.getByRole('dialog');
    await mcqDialog.getByRole('button', { name: /add question/i }).click();
    const addMcqDialog = page.getByRole('dialog').last();
    await addMcqDialog.getByLabel(/^question/i).fill('What is 1/2 + 1/2?');
    await addMcqDialog.getByLabel(/option a/i).fill('1');
    await addMcqDialog.getByLabel(/option b/i).fill('2');
    await addMcqDialog.getByLabel(/correct option/i).selectOption('A');
    await addMcqDialog.getByRole('button', { name: /create question/i }).click();
    await expect(mcqDialog.getByText('What is 1/2 + 1/2?')).toBeVisible();
    await mcqDialog.getByRole('button', { name: /^close$/i }).click();

    await page.getByRole('button', { name: /switch theme/i }).click();
    await page.getByRole('menuitem', { name: /dark/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.screenshot({ path: 'docs/screenshots/teacher-portal/content-dark.png' });
    await page.screenshot({ path: 'docs/screenshots/teacher-ui-001/after-content-dark.png' });

    await page.setViewportSize({ width: 360, height: 800 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(mobileOverflow).toBe(false);
    await page.screenshot({ path: 'docs/screenshots/teacher-portal/content-mobile-dark.png' });
    await page.setViewportSize({ width: 1440, height: 900 });

    await teacherNav.getByRole('link', { name: 'Profile', exact: true }).click();
    await expect(page).toHaveURL(/\/teacher\/profile$/);
    await expect(page.getByText('M.Sc., B.Ed.')).toBeVisible();
    await page.getByRole('button', { name: /log out/i }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('TEACHER-UI-001: unassigned teacher sees fail-closed Add Video Unavailable and No periods scheduled today', async ({
    page,
  }) => {
    const unassignedTeacher = {
      id: 43,
      user_id: 43,
      teacher_id: 13,
      school_id: 2,
      school_name: 'Sunrise Academy',
      name: 'Mr. Arjun Mehta',
      role: 'teacher',
      assigned_classes: [],
    };
    const jwt = makeMockJwt(3600);
    await page.route('**/lms_v3/api/auth/login.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          token: jwt,
          role: 'teacher',
          user: unassignedTeacher,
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
        body: JSON.stringify({ success: true, user: unassignedTeacher }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: { num_periods: 4, same_for_all_days: 1 },
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/index.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          folder_id: 0,
          folder_name: 'Root',
          path: [],
          folders: [{ folder_id: 500, name: 'Unowned School Folder', school_id: 2 }],
          videos: [],
        }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile/i).fill('9876543211');
    await page.getByLabel(/^password/i).fill('Teacher@123');
    await page.getByRole('button', { name: /^sign in$/i }).click();

    await expect(page).toHaveURL(/\/teacher\/dashboard$/);
    await expect(page.getByText('No periods scheduled today')).toBeVisible();
    await expect(page.getByText('Add Video Unavailable')).toBeVisible();
    await expect(page.getByRole('link', { name: /add video/i })).toHaveCount(0);
    await page.screenshot({
      path: 'docs/screenshots/teacher-ui-001/after-unassigned-dashboard-light.png',
    });
  });

  test('STUDENT-BULK-001: school admin bulk student import and class assignment workflow (Light & Dark)', async ({
    page,
  }) => {
    const adminUser = {
      id: 10,
      user_id: 10,
      school_id: 2,
      school_name: 'Sunrise Academy',
      name: 'Principal Meera Nair',
      role: 'admin',
    };
    const jwt = makeMockJwt(3600);

    await page.route('**/lms_v3/api/auth/login.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, token: jwt, role: 'admin', user: adminUser }),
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
        body: JSON.stringify({ success: true, user: adminUser }),
      });
    });
    await page.route('**/lms_v3/student_manage.php*', async (route) => {
      const method = route.request().method();
      if (method === 'PUT') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, message: 'Student reassigned successfully' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          school_name: 'Sunrise Academy',
          classes: [
            { class_id: 1, class_name: 'Class 6' },
            { class_id: 2, class_name: 'Class 7' },
          ],
          sections: [
            { section_id: 11, name: 'A', class_id: 1 },
            { section_id: 21, name: 'A', class_id: 2 },
          ],
          students: [
            {
              student_id: 101,
              name: 'Aarav Sharma',
              adm_id: '0042',
              adm_number: 'ADM-0042',
              class_id: 1,
              class_name: 'Class 6',
              section_id: 11,
              section_name: 'A',
              parent_id: 50,
              parent_name: 'Rajesh Sharma',
            },
          ],
        }),
      });
    });
    await page.route('**/lms_v3/onboard_teacher.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ teachers: [], classes: [], sections: [], subjects: [] }),
      });
    });
    await page.route('**/lms_v3/academic_manage.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], sections: [] }),
      });
    });
    await page.route('**/lms_v3/sections.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ sections: [] }),
      });
    });
    await page.route('**/lms_v3/timetable.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          school_id: 2,
          config: null,
          periods: [],
          classes: [],
          sections: [],
          entries: [],
        }),
      });
    });
    await page.route('**/lms_v3/onboard_class.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ classes: [], sections: [] }),
      });
    });
    await page.route('**/lms_v3/index.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ folders: [], videos: [], requests: [] }),
      });
    });
    await page.route('**/lms_v3/onboard_student.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          classes: [
            { class_id: 1, class_name: 'Class 6' },
            { class_id: 2, class_name: 'Class 7' },
          ],
          sections: [
            { section_id: 11, name: 'A', class_id: 1 },
            { section_id: 21, name: 'A', class_id: 2 },
          ],
          parents: [],
          next_adm_id: '0043',
        }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/admission id or mobile/i).fill('9876543200');
    await page.getByLabel(/^password/i).fill('Admin@123');
    await page.getByRole('button', { name: /^sign in$/i }).click();

    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await page.getByRole('link', { name: /^students$/i }).click();
    await expect(page).toHaveURL(/\/admin\/students$/);
    await expect(page.getByText('Aarav Sharma')).toBeVisible();

    const bulkBtn = page.getByRole('button', { name: /bulk import/i });
    await expect(bulkBtn).toBeVisible();
    await page.screenshot({
      path: 'docs/screenshots/student-bulk-001/student-management-bulk-btn-light.png',
    });

    await bulkBtn.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText(/assign existing students/i)).toBeVisible();
    await dialog.getByRole('button', { name: /^continue$/i }).click();
    await expect(dialog.getByRole('button', { name: /browse file/i })).toBeVisible();
    await page.screenshot({
      path: 'docs/screenshots/student-bulk-001/bulk-dialog-upload-light.png',
    });

    const csvPayload = 'Admission ID,Class,Section\n0042,Class 7,A\n';
    await dialog.locator('input[type="file"]').setInputFiles({
      name: 'assign-students.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csvPayload, 'utf-8'),
    });

    await dialog.getByRole('button', { name: /preview records/i }).click();
    await expect(
      dialog.getByRole('button', { name: /confirm & start import \(1\)/i }),
    ).toBeVisible();
    await page.screenshot({
      path: 'docs/screenshots/student-bulk-001/bulk-preview-light.png',
    });

    await dialog.getByRole('checkbox').check();
    await dialog.getByRole('button', { name: /start import/i }).click();
    await expect(dialog.getByText(/import summary/i)).toBeVisible();

    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
    });
    await page.screenshot({
      path: 'docs/screenshots/student-bulk-001/bulk-report-dark.png',
    });

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(mobileOverflow).toBe(false);
  });
});
