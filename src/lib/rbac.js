/**
 * RBAC (Role-Based Access Control) untuk DreamCampus
 * 
 * Struktur Role:
 * - admin: Full access ke semua fitur admin
 * - editor: Bisa create/update/delete konten (kampus, jurusan)
 * - viewer: Read-only access ke dashboard & statistik
 */

import { supabase } from './supabase'

export const ROLES = {
  ADMIN: 'admin',
  EDITOR: 'editor',
  VIEWER: 'viewer',
}

export const VALID_ROLES = Object.values(ROLES)

export function isValidRole(role) {
  return typeof role === 'string' && VALID_ROLES.includes(role)
}

export const PERMISSIONS = {
  // Kampus
  CAMPUS_READ: 'campus:read',
  CAMPUS_CREATE: 'campus:create',
  CAMPUS_UPDATE: 'campus:update',
  CAMPUS_DELETE: 'campus:delete',
  CAMPUS_DELETE_ALL: 'campus:delete_all',
  
  // Jurusan
  MAJOR_READ: 'major:read',
  MAJOR_CREATE: 'major:create',
  MAJOR_UPDATE: 'major:update',
  MAJOR_DELETE: 'major:delete',
  MAJOR_DELETE_ALL: 'major:delete_all',
  
  // Statistik
  STATS_READ: 'stats:read',
  
  // Import/Export
  DATA_IMPORT: 'data:import',
  DATA_EXPORT: 'data:export',
  
  // Iklan & Notifikasi
  ADS_MANAGE: 'ads:manage',
  NOTIF_MANAGE: 'notif:manage',
  
  // Fitur & Bobot
  FEATURE_MANAGE: 'feature:manage',
  WEIGHT_MANAGE: 'weight:manage',
  
  // Recycle Bin
  RECYCLE_READ: 'recycle:read',
  RECYCLE_RESTORE: 'recycle:restore',
  RECYCLE_DELETE: 'recycle:delete',
}

export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [
    PERMISSIONS.CAMPUS_READ,
    PERMISSIONS.CAMPUS_CREATE,
    PERMISSIONS.CAMPUS_UPDATE,
    PERMISSIONS.CAMPUS_DELETE,
    PERMISSIONS.CAMPUS_DELETE_ALL,
    PERMISSIONS.MAJOR_READ,
    PERMISSIONS.MAJOR_CREATE,
    PERMISSIONS.MAJOR_UPDATE,
    PERMISSIONS.MAJOR_DELETE,
    PERMISSIONS.MAJOR_DELETE_ALL,
    PERMISSIONS.STATS_READ,
    PERMISSIONS.DATA_IMPORT,
    PERMISSIONS.DATA_EXPORT,
    PERMISSIONS.ADS_MANAGE,
    PERMISSIONS.NOTIF_MANAGE,
    PERMISSIONS.FEATURE_MANAGE,
    PERMISSIONS.WEIGHT_MANAGE,
    PERMISSIONS.RECYCLE_READ,
    PERMISSIONS.RECYCLE_RESTORE,
    PERMISSIONS.RECYCLE_DELETE,
  ],
  [ROLES.EDITOR]: [
    PERMISSIONS.CAMPUS_READ,
    PERMISSIONS.CAMPUS_CREATE,
    PERMISSIONS.CAMPUS_UPDATE,
    PERMISSIONS.CAMPUS_DELETE,
    PERMISSIONS.MAJOR_READ,
    PERMISSIONS.MAJOR_CREATE,
    PERMISSIONS.MAJOR_UPDATE,
    PERMISSIONS.MAJOR_DELETE,
    PERMISSIONS.STATS_READ,
    PERMISSIONS.DATA_EXPORT,
    PERMISSIONS.ADS_MANAGE,
    PERMISSIONS.NOTIF_MANAGE,
    PERMISSIONS.RECYCLE_READ,
    PERMISSIONS.RECYCLE_RESTORE,
  ],
  [ROLES.VIEWER]: [
    PERMISSIONS.CAMPUS_READ,
    PERMISSIONS.MAJOR_READ,
    PERMISSIONS.STATS_READ,
    PERMISSIONS.RECYCLE_READ,
  ],
}

export function hasPermission(userRole, permission) {
  if (!isValidRole(userRole)) return false
  const permissions = ROLE_PERMISSIONS[userRole] || []
  return permissions.includes(permission)
}

export function checkMultiplePermissions(userRole, permissions) {
  if (!isValidRole(userRole)) return false
  const userPermissions = ROLE_PERMISSIONS[userRole] || []
  return permissions.every(p => userPermissions.includes(p))
}

export function checkAnyPermission(userRole, permissions) {
  if (!isValidRole(userRole)) return false
  const userPermissions = ROLE_PERMISSIONS[userRole] || []
  return permissions.some(p => userPermissions.includes(p))
}

/**
 * Ambil role pengguna dari tabel public.user_roles (tidak bisa diubah oleh user).
 * Mengembalikan null jika user tidak punya baris role atau role tidak valid.
 */
export async function fetchUserRole(userId) {
  if (!userId) return null

  try {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle()

    if (error) {
      console.error('Failed to fetch user role:', error.message)
      return null
    }

    return isValidRole(data?.role) ? data.role : null
  } catch (err) {
    console.error('Unexpected error fetching user role:', err)
    return null
  }
}
