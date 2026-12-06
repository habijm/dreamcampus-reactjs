import { Routes, Route, Navigate } from 'react-router-dom'
import AdminLayout from '@/components/admin/AdminLayout'
import NoAccess from '@/components/admin/NoAccess'
import { RequirePermission } from '@/lib/AuthContext'
import { PERMISSIONS } from '@/lib/rbac'

import AdminLoginPage      from '@/pages/admin/AdminLoginPage'
import AdminDashboardPage  from '@/pages/admin/AdminDashboardPage'
import AdminCampusPage     from '@/pages/admin/AdminCampusPage'
import AdminMajorPage      from '@/pages/admin/AdminMajorPage'
import AdminStatistikPage  from '@/pages/admin/AdminStatistikPage'
import AdminImportPage     from '@/pages/admin/AdminImportPage'
import AdminFiturPage      from '@/pages/admin/AdminFiturPage'
import AdminIklanPage      from '@/pages/admin/AdminIklanPage'
import AdminRecycleBinPage from '@/pages/admin/AdminRecycleBinPage'
import AdminWeightPage     from '@/pages/admin/AdminWeightPage'

export default function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="login" element={<AdminLoginPage />} />
      <Route element={<AdminLayout />}>
        <Route path="dashboard" element={
          <RequirePermission permission={PERMISSIONS.STATS_READ} fallback={<NoAccess showHomeLink={false} />}>
            <AdminDashboardPage />
          </RequirePermission>
        } />
        <Route path="kampus" element={
          <RequirePermission permission={PERMISSIONS.CAMPUS_READ} fallback={<NoAccess showHomeLink={false} />}>
            <AdminCampusPage />
          </RequirePermission>
        } />
        <Route path="jurusan" element={
          <RequirePermission permission={PERMISSIONS.MAJOR_READ} fallback={<NoAccess showHomeLink={false} />}>
            <AdminMajorPage />
          </RequirePermission>
        } />
        <Route path="import" element={
          <RequirePermission permission={PERMISSIONS.DATA_IMPORT} fallback={<NoAccess showHomeLink={false} />}>
            <AdminImportPage />
          </RequirePermission>
        } />
        <Route path="statistik" element={
          <RequirePermission permission={PERMISSIONS.STATS_READ} fallback={<NoAccess showHomeLink={false} />}>
            <AdminStatistikPage />
          </RequirePermission>
        } />
        <Route path="fitur" element={
          <RequirePermission permission={PERMISSIONS.FEATURE_MANAGE} fallback={<NoAccess showHomeLink={false} />}>
            <AdminFiturPage />
          </RequirePermission>
        } />
        <Route path="iklan" element={
          <RequirePermission permission={PERMISSIONS.ADS_MANAGE} fallback={<NoAccess showHomeLink={false} />}>
            <AdminIklanPage />
          </RequirePermission>
        } />
        <Route path="bobot" element={
          <RequirePermission permission={PERMISSIONS.WEIGHT_MANAGE} fallback={<NoAccess showHomeLink={false} />}>
            <AdminWeightPage />
          </RequirePermission>
        } />
        <Route path="recycle-bin" element={
          <RequirePermission permission={PERMISSIONS.RECYCLE_READ} fallback={<NoAccess showHomeLink={false} />}>
            <AdminRecycleBinPage />
          </RequirePermission>
        } />
      </Route>
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  )
}
