/**
 * RBAC (Role-Based Access Control) untuk DreamCampus
 * 
 * Struktur Role:
 * - admin: Full access ke semua fitur admin
 * - editor: Bisa create/update/delete konten (kampus, jurusan)
 * - viewer: Read-only access ke dashboard & statistik
 */

export const ROLES = {
  ADMIN: 'admin',
  EDITOR: 'editor',
  VIEWER: 'viewer',
}

export const PERMISSIONS = {
  // Kampus
  CAMPUS_READ: 'campus:read',
  CAMPUS_CREATE: 'campus:create',
  CAMPUS_UPDATE: 'campus:update',
  CAMPUS_DELETE: 'campus:delete',
  
  // Jurusan
  MAJOR_READ: 'major:read',
  MAJOR_CREATE: 'major:create',
  MAJOR_UPDATE: 'major:update',
  MAJOR_DELETE: 'major:delete',
  
  // Statistik
  STATS_READ: 'stats:read',
  
  // Import/Export
  DATA_IMPORT: 'data:import',
  DATA_EXPORT: 'data:export',
  
  // Iklan & Notifikasi
  ADS_MANAGE: 'ads:manage',
  NOTIF_MANAGE: 'notif:manage',
  
  // Fitur
  FEATURE_MANAGE: 'feature:manage',
  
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
    PERMISSIONS.MAJOR_READ,
    PERMISSIONS.MAJOR_CREATE,
    PERMISSIONS.MAJOR_UPDATE,
    PERMISSIONS.MAJOR_DELETE,
    PERMISSIONS.STATS_READ,
    PERMISSIONS.DATA_IMPORT,
    PERMISSIONS.DATA_EXPORT,
    PERMISSIONS.ADS_MANAGE,
    PERMISSIONS.NOTIF_MANAGE,
    PERMISSIONS.FEATURE_MANAGE,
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
  const permissions = ROLE_PERMISSIONS[userRole] || []
  return permissions.includes(permission)
}

export function checkMultiplePermissions(userRole, permissions) {
  const userPermissions = ROLE_PERMISSIONS[userRole] || []
  return permissions.every(p => userPermissions.includes(p))
}

export function checkAnyPermission(userRole, permissions) {
  const userPermissions = ROLE_PERMISSIONS[userRole] || []
  return permissions.some(p => userPermissions.includes(p))
}

export function getRoleFromUser(user) {
  if (!user) return null
  const metadataRole = user.user_metadata?.role || user.raw_user_meta_data?.role
  return metadataRole || ROLES.VIEWER
}
