import { describe, expect, it } from 'vitest';
import { getRouteForRole, isSupportedPortalRole } from '@/api/adapters/roleAdapter';
import { createAppQueryClient } from '@/app/config/queryClient';
import { clearPortalCache, queryKeys } from '@/app/config/queryKeys';

describe('Role adapter & school-scoped query keys', () => {
  it('maps supported portal roles with exact capitalization', () => {
    expect(getRouteForRole('Superadmin')).toBe('/superadmin/dashboard');
    expect(getRouteForRole('admin')).toBe('/admin/dashboard');
    expect(getRouteForRole('teacher')).toBe('/teacher/dashboard');
    expect(getRouteForRole('student')).toBe('/student/dashboard');
  });

  it('routes recognized but unsupported parent role to /unsupported-role', () => {
    expect(isSupportedPortalRole('teacher')).toBe(true);
    expect(isSupportedPortalRole('parent')).toBe(false);
    expect(getRouteForRole('parent')).toBe('/unsupported-role');
  });

  it('isolates query keys by role, userId, and schoolId and clears cache on context reset', () => {
    const keySchool1 = queryKeys.scoped(
      { role: 'Superadmin', userId: 1, schoolId: 10 },
      'students',
    );
    const keySchool2 = queryKeys.scoped(
      { role: 'Superadmin', userId: 1, schoolId: 20 },
      'students',
    );
    expect(keySchool1).not.toEqual(keySchool2);

    const qc = createAppQueryClient();
    qc.setQueryData(keySchool1, [{ id: 1 }]);
    expect(qc.getQueryData(keySchool1)).toHaveLength(1);
    clearPortalCache(qc);
    expect(qc.getQueryData(keySchool1)).toBeUndefined();
  });
});
