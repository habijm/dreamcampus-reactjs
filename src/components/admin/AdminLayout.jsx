import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate, Outlet, Navigate } from 'react-router-dom'
import {
  GraduationCap, LayoutDashboard, Building2, BookOpen,
  BarChart3, LogOut, Menu, ChevronRight, Shield,
  Upload, Settings, Megaphone, Trash2, Moon, Sun
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { getBinCount } from '@/lib/recycleBin'
import { useDarkMode } from '@/lib/darkMode'
import { useAuth } from '@/lib/AuthContext'
import { isValidRole, PERMISSIONS } from '@/lib/rbac'
import NoAccess from '@/components/admin/NoAccess'

const ROLE_LABELS = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer',
}

const PAGE_TITLES = {
  '/admin/dashboard': 'Dashboard',
  '/admin/kampus': 'Manajemen Kampus',
  '/admin/jurusan': 'Manajemen Jurusan',
  '/admin/import': 'Import Data',
  '/admin/iklan': 'Iklan & Notifikasi',
  '/admin/fitur': 'Pengaturan Fitur',
  '/admin/bobot': 'Bobot Skor',
  '/admin/statistik': 'Statistik',
  '/admin/recycle-bin': 'Recycle Bin',
}

const NAV_GROUPS = [
  {
    label: 'Utama',
    items: [
      { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: PERMISSIONS.STATS_READ },
    ],
  },
  {
    label: 'Konten',
    items: [
      { href: '/admin/kampus',  label: 'Kampus',      icon: Building2, permission: PERMISSIONS.CAMPUS_READ },
      { href: '/admin/jurusan', label: 'Jurusan',     icon: BookOpen,  permission: PERMISSIONS.MAJOR_READ },
      { href: '/admin/import',  label: 'Import Data', icon: Upload,    permission: PERMISSIONS.DATA_IMPORT },
    ],
  },
  {
    label: 'Pengaturan',
    items: [
      { href: '/admin/iklan',      label: 'Iklan & Notifikasi', icon: Megaphone, permission: PERMISSIONS.ADS_MANAGE },
      { href: '/admin/fitur',      label: 'Fitur',              icon: Settings,  permission: PERMISSIONS.FEATURE_MANAGE },
      { href: '/admin/bobot',      label: 'Bobot Skor',         icon: BarChart3, permission: PERMISSIONS.WEIGHT_MANAGE },
      { href: '/admin/statistik',  label: 'Statistik',          icon: BarChart3, permission: PERMISSIONS.STATS_READ },
    ],
  },
  {
    label: 'Sistem',
    items: [
      { href: '/admin/recycle-bin', label: 'Recycle Bin', icon: Trash2, badge: true, permission: PERMISSIONS.RECYCLE_READ },
    ],
  },
]

// ─── Nav Item ──────────────────────────────────────────────────────
function NavItem({ item, collapsed, binCount, onClick }) {
  const { pathname } = useLocation()
  const active = pathname === item.href

  return (
    <Link
      to={item.href}
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-xl text-small font-medium transition-colors duration-150 relative',
        active
          ? 'bg-primary-soft text-primary font-semibold'
          : 'text-muted-foreground hover:bg-primary-softer hover:text-foreground'
      )}
    >
      <item.icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-primary' : 'text-muted-foreground')} />

      {!collapsed && <span className="flex-1">{item.label}</span>}

      {/* Badge: count untuk recycle bin */}
      {item.badge && binCount > 0 && (
        <span className={cn(
          'flex items-center justify-center rounded-full text-xs font-bold leading-none',
          collapsed
            ? 'absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px]'
            : 'min-w-[20px] h-5 px-1.5 bg-red-500 text-white'
        )}>
          {binCount > 99 ? '99+' : binCount}
        </span>
      )}
    </Link>
  )
}

// ─── Sidebar Content (module-level agar tidak remount tiap render) ───
function SidebarContent({ collapsed, binCount, visibleNavGroups, onNavClick, onLogout }) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 gradient-primary rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <div>
              <div className="font-display font-extrabold text-base leading-tight">
                <span>Dream</span><span className="text-gradient">Campus</span>
              </div>
              <div className="flex items-center gap-1 mt-0.5">
                <Shield className="w-3 h-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Admin Panel</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Nav groups */}
      <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
        {visibleNavGroups.map(group => (
          <div key={group.label}>
            {!collapsed && (
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-1.5">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map(item => (
                <NavItem
                  key={item.href}
                  item={item}
                  collapsed={collapsed}
                  binCount={binCount}
                  onClick={onNavClick}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom actions */}
      <div className="p-3 border-t border-border space-y-1">
        <Button
          variant="ghost" size="sm"
          onClick={onLogout}
          className={cn(
            'w-full text-red-500 hover:text-red-500 hover:bg-red-500/10 gap-2 justify-start',
            collapsed && 'px-2'
          )}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && 'Keluar'}
        </Button>
        {!collapsed && (
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-muted-foreground hover:bg-muted transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />Lihat Website
          </Link>
        )}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════
export default function AdminLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { isDark, toggle: toggleDarkMode } = useDarkMode()
  const { user, role, loading, hasPermission, signOut } = useAuth()
  const [collapsed, setCollapsed]   = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [binCount, setBinCount]     = useState(0)

  // ── Tutup mobile drawer saat tekan Escape atau ganti route ──
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  // ── Recycle bin count (sync dari Supabase) ──
  useEffect(() => {
    let active = true
    async function syncCount() {
      try {
        const count = await getBinCount()
        if (active) setBinCount(count)
      } catch {
        // Abaikan jika gagal memuat count
      }
    }
    syncCount()
    window.addEventListener('dc-recycle-bin-changed', syncCount)
    return () => {
      active = false
      window.removeEventListener('dc-recycle-bin-changed', syncCount)
    }
  }, [])

  async function handleLogout() {
    await signOut()
    navigate('/admin/login', { replace: true })
  }

  // ── Loading state ──
  if (loading) {
    return (
      <div className={cn('min-h-screen flex items-center justify-center bg-background text-foreground', isDark && 'admin-dark')}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Memeriksa sesi...</p>
        </div>
      </div>
    )
  }

  if (!user) return <Navigate to="/admin/login" replace />

  if (!isValidRole(role)) {
    return (
      <div className={cn('min-h-screen flex items-center justify-center bg-background text-foreground', isDark && 'admin-dark')}>
        <NoAccess
          title="Tidak Punya Akses"
          message={`Akun ${user.email || ''} tidak memiliki role admin, editor, atau viewer yang sah.`}
          onSignOut={handleLogout}
        />
      </div>
    )
  }

  const visibleNavGroups = NAV_GROUPS
    .map(group => ({
      ...group,
      items: group.items.filter(item => !item.permission || hasPermission(item.permission)),
    }))
    .filter(group => group.items.length > 0)

  const pageTitle = PAGE_TITLES[pathname] || 'Admin Panel'

  return (
    <div className={cn('min-h-dvh flex overflow-hidden', isDark ? 'admin-dark bg-background text-foreground' : 'bg-background text-foreground')}>

      {/* ── Desktop sidebar ── */}
      <aside className={cn(
        'hidden lg:flex flex-col bg-card border-r border-border transition-all duration-300 flex-shrink-0 relative',
        collapsed ? 'w-16' : 'w-60'
      )}>
        <SidebarContent
          collapsed={collapsed}
          binCount={binCount}
          visibleNavGroups={visibleNavGroups}
          onLogout={handleLogout}
        />
        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute left-full top-20 bg-card border border-border rounded-r-lg p-1.5 shadow-sm hover:bg-muted transition-colors z-10"
          style={{ marginLeft: '-1px' }}
        >
          <ChevronRight className={cn(
            'w-3.5 h-3.5 text-muted-foreground transition-transform',
            collapsed ? '' : 'rotate-180'
          )} />
        </button>
      </aside>

      {/* ── Mobile overlay ── */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className={`fixed inset-0 backdrop-blur-sm ${
              isDark ? 'bg-black/60' : 'bg-black/40'
            }`}
            onClick={() => setMobileOpen(false)}
          />
          <aside
            id="admin-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu admin"
            className="relative w-60 bg-card shadow-2xl z-10"
          >
            <SidebarContent
              collapsed={false}
              binCount={binCount}
              visibleNavGroups={visibleNavGroups}
              onNavClick={() => setMobileOpen(false)}
              onLogout={handleLogout}
            />
          </aside>
        </div>
      )}

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="sticky top-0 z-40 bg-card border-b border-border h-14 flex items-center px-4 gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            aria-controls="admin-mobile-drawer"
            aria-label="Buka menu admin"
            className="lg:hidden h-11 w-11 inline-flex items-center justify-center rounded-xl hover:bg-primary-soft transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <h2 className="font-display font-bold text-base text-foreground truncate">{pageTitle}</h2>

          <div className="flex-1" />

          {/* Recycle bin indicator in header (mobile) */}
          {binCount > 0 && (
            <Link
              to="/admin/recycle-bin"
              className="flex items-center gap-1.5 text-xs font-medium text-red-500 bg-red-500/10 border border-red-500/25 rounded-full px-3 py-1.5 hover:bg-red-500/15 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{binCount} item di Recycle Bin</span>
            </Link>
          )}

          <div className="flex items-center gap-2">
            {/* Dark mode toggle */}
            <button
              type="button"
              onClick={toggleDarkMode}
              className="h-11 w-11 inline-flex items-center justify-center rounded-xl hover:bg-primary-soft transition-colors"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-muted-foreground" />
              )}
            </button>

            <div className="w-9 h-9 bg-primary-soft text-primary border border-border rounded-xl flex items-center justify-center font-display font-bold text-small">
              {(user.email?.[0] || 'A').toUpperCase()}
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-foreground leading-tight">
                {ROLE_LABELS[role] || role}
              </p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 bg-background">
          <div className="max-w-full"><Outlet /></div>
        </main>
      </div>
    </div>
  )
}
