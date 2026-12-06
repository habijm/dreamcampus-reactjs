const mockMaybeSingle = jest.fn()
const mockEq = jest.fn(() => ({ maybeSingle: mockMaybeSingle }))
const mockSelect = jest.fn(() => ({ eq: mockEq }))
const mockFrom = jest.fn(() => ({ select: mockSelect }))

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: (...args) => mockFrom(...args),
  },
}))

import {
  ROLES,
  PERMISSIONS,
  hasPermission,
  checkMultiplePermissions,
  checkAnyPermission,
  isValidRole,
  fetchUserRole,
} from '@/lib/rbac'

describe('rbac.js', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('isValidRole', () => {
    test('returns true for admin, editor, viewer', () => {
      expect(isValidRole(ROLES.ADMIN)).toBe(true)
      expect(isValidRole(ROLES.EDITOR)).toBe(true)
      expect(isValidRole(ROLES.VIEWER)).toBe(true)
    })

    test('returns false for null, undefined, and unknown roles', () => {
      expect(isValidRole(null)).toBe(false)
      expect(isValidRole(undefined)).toBe(false)
      expect(isValidRole('')).toBe(false)
      expect(isValidRole('superadmin')).toBe(false)
    })
  })

  describe('hasPermission by role', () => {
    test('admin has full permissions including delete_all, import, feature, weight, recycle:delete', () => {
      expect(hasPermission(ROLES.ADMIN, PERMISSIONS.CAMPUS_READ)).toBe(true)
      expect(hasPermission(ROLES.ADMIN, PERMISSIONS.CAMPUS_DELETE_ALL)).toBe(true)
      expect(hasPermission(ROLES.ADMIN, PERMISSIONS.MAJOR_DELETE_ALL)).toBe(true)
      expect(hasPermission(ROLES.ADMIN, PERMISSIONS.DATA_IMPORT)).toBe(true)
      expect(hasPermission(ROLES.ADMIN, PERMISSIONS.FEATURE_MANAGE)).toBe(true)
      expect(hasPermission(ROLES.ADMIN, PERMISSIONS.WEIGHT_MANAGE)).toBe(true)
      expect(hasPermission(ROLES.ADMIN, PERMISSIONS.RECYCLE_DELETE)).toBe(true)
    })

    test('editor can manage content/ads/restore but cannot delete_all, import, manage features/weights, or permanent delete', () => {
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.CAMPUS_CREATE)).toBe(true)
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.CAMPUS_UPDATE)).toBe(true)
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.CAMPUS_DELETE)).toBe(true)
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.MAJOR_UPDATE)).toBe(true)
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.ADS_MANAGE)).toBe(true)
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.RECYCLE_RESTORE)).toBe(true)

      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.CAMPUS_DELETE_ALL)).toBe(false)
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.MAJOR_DELETE_ALL)).toBe(false)
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.DATA_IMPORT)).toBe(false)
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.FEATURE_MANAGE)).toBe(false)
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.WEIGHT_MANAGE)).toBe(false)
      expect(hasPermission(ROLES.EDITOR, PERMISSIONS.RECYCLE_DELETE)).toBe(false)
    })

    test('viewer has read-only permissions', () => {
      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.CAMPUS_READ)).toBe(true)
      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.MAJOR_READ)).toBe(true)
      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.STATS_READ)).toBe(true)
      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.RECYCLE_READ)).toBe(true)

      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.CAMPUS_CREATE)).toBe(false)
      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.CAMPUS_UPDATE)).toBe(false)
      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.CAMPUS_DELETE)).toBe(false)
      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.CAMPUS_DELETE_ALL)).toBe(false)
      expect(hasPermission(ROLES.VIEWER, PERMISSIONS.ADS_MANAGE)).toBe(false)
    })

    test('null or unknown role has no permissions', () => {
      expect(hasPermission(null, PERMISSIONS.CAMPUS_READ)).toBe(false)
      expect(hasPermission(undefined, PERMISSIONS.STATS_READ)).toBe(false)
      expect(hasPermission('guest', PERMISSIONS.CAMPUS_READ)).toBe(false)
    })
  })

  describe('checkMultiplePermissions & checkAnyPermission', () => {
    test('checks multiple permissions accurately', () => {
      expect(
        checkMultiplePermissions(ROLES.EDITOR, [PERMISSIONS.CAMPUS_READ, PERMISSIONS.CAMPUS_UPDATE])
      ).toBe(true)
      expect(
        checkMultiplePermissions(ROLES.EDITOR, [PERMISSIONS.CAMPUS_UPDATE, PERMISSIONS.CAMPUS_DELETE_ALL])
      ).toBe(false)
      expect(
        checkMultiplePermissions(null, [PERMISSIONS.CAMPUS_READ])
      ).toBe(false)
    })

    test('checks any permission accurately', () => {
      expect(
        checkAnyPermission(ROLES.VIEWER, [PERMISSIONS.CAMPUS_UPDATE, PERMISSIONS.CAMPUS_READ])
      ).toBe(true)
      expect(
        checkAnyPermission(ROLES.VIEWER, [PERMISSIONS.CAMPUS_UPDATE, PERMISSIONS.FEATURE_MANAGE])
      ).toBe(false)
      expect(
        checkAnyPermission(null, [PERMISSIONS.CAMPUS_READ])
      ).toBe(false)
    })
  })

  describe('fetchUserRole', () => {
    test('returns null without querying if userId is missing', async () => {
      await expect(fetchUserRole(null)).resolves.toBeNull()
      await expect(fetchUserRole(undefined)).resolves.toBeNull()
      expect(mockFrom).not.toHaveBeenCalled()
    })

    test('queries public.user_roles and returns valid role', async () => {
      mockMaybeSingle.mockResolvedValueOnce({ data: { role: 'admin' }, error: null })
      await expect(fetchUserRole('user-1')).resolves.toBe('admin')
      expect(mockFrom).toHaveBeenCalledWith('user_roles')
      expect(mockSelect).toHaveBeenCalledWith('role')
      expect(mockEq).toHaveBeenCalledWith('user_id', 'user-1')
    })

    test('returns null if user has no row in user_roles (no default viewer)', async () => {
      mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null })
      await expect(fetchUserRole('user-2')).resolves.toBeNull()
    })

    test('returns null if role in database is invalid or query errors', async () => {
      mockMaybeSingle.mockResolvedValueOnce({ data: { role: 'superadmin' }, error: null })
      await expect(fetchUserRole('user-3')).resolves.toBeNull()

      const spy = jest.spyOn(console, 'error').mockImplementation(() => {})
      mockMaybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'RLS denied' } })
      await expect(fetchUserRole('user-4')).resolves.toBeNull()
      spy.mockRestore()
    })
  })
})
