import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate, Outlet, Navigate } from 'react-router-dom'
import {
  GraduationCap, LayoutDashboard, Building2, BookOpen,
  BarChart3, LogOut, Menu, ChevronRight, Shield,
  Upload, Settings, Megaphone, Trash2, Moon, Sun
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { adminLogout, getAdminSession } from '@/lib/services'
import { getBinCount } from '@/lib/recycleBin'
import { useDarkMode } from '@/lib/darkMode'
import { supabase } from '@/lib/supabase'



  const NAV_GROUPS = [
    {
      label: 'Utama',
      items: [
        { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      ],
    },
    {
      label: 'Konten',
      items: [
        { href: '/admin/kampus',  label: 'Kampus',      icon: Building2  },
        { href: '/admin/jurusan', label: 'Jurusan',     icon: BookOpen   },
        { href: '/admin/import',  label: 'Import Data', icon: Upload     },
      ],
    },
    {
      label: 'Pengaturan',
      items: [
        { href: '/admin/iklan',      label: 'Iklan & Notifikasi', icon: Megaphone  },
        { href: '/admin/fitur',      label: 'Fitur',              icon: Settings   },
        { href: '/admin/bobot',      label: 'Bobot Skor',         icon: BarChart3  },
        { href: '/admin/statistik',  label: 'Statistik',          icon: BarChart3  },
      ],
    },
    {
      label: 'Sistem',
      items: [
        { href: '/admin/recycle-bin', label: 'Recycle Bin', icon: Trash2, badge: true },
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
        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative',
        active
          ? 'gradient-primary text-white shadow-md'
          : 'text-muted-foreground hover:bg-muted hover:text-primary'
      )}
    >
      <item.icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-white' : 'text-muted-foreground')} />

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

// ══════════════════════════════════════════════════════════════════
export default function AdminLayout() {
  const navigate = useNavigate()
  const { isDark, toggle: toggleDarkMode } = useDarkMode()
  const [collapsed, setCollapsed]   = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [authState, setAuthState]   = useState('loading')
  const [binCount, setBinCount]     = useState(0)

  // ── Auth check ──
  useEffect(() => {
    async function checkAuth() {
      const { session } = await getAdminSession()
      setAuthState(session ? 'auth' : 'unauth')
    }
    checkAuth()
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setAuthState(session ? 'auth' : 'unauth')
    })
    
    return () => subscription.unsubscribe()
  }, [])

  // ── Recycle bin count (sync dengan localStorage) ──
  useEffect(() => {
    function syncCount() { setBinCount(getBinCount()) }
    syncCount()
    window.addEventListener('dc-recycle-bin-changed', syncCount)
    return () => window.removeEventListener('dc-recycle-bin-changed', syncCount)
  }, [])

  async function handleLogout() {
    await adminLogout()
    navigate('/admin/login')
  }

  // ── Loading state ──
  if (authState === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-200 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Memeriksa sesi...</p>
        </div>
      </div>
    )
  }

  if (authState === 'unauth') return <Navigate to="/admin/login" replace />

  // ── Sidebar content ──
  const SidebarContent = ({ onNavClick }) => (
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
        {NAV_GROUPS.map(group => (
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
          onClick={handleLogout}
          className={cn(
            'w-full text-red-500 hover:text-red-600 hover:bg-red-50 gap-2 justify-start',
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

  return (
    <div className={cn('min-h-screen flex overflow-hidden', isDark ? 'admin-dark bg-background' : 'bg-slate-50')}>

      {/* ── Desktop sidebar ── */}
      <aside className={cn(
        'hidden lg:flex flex-col bg-card border-r border-border transition-all duration-300 flex-shrink-0 relative',
        collapsed ? 'w-16' : 'w-60'
      )}>
        <SidebarContent />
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
          <aside className="relative w-60 bg-card shadow-2xl z-10">
            <SidebarContent onNavClick={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="sticky top-0 z-40 bg-card border-b border-border h-14 flex items-center px-4 gap-3 flex-shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex-1" />

          {/* Recycle bin indicator in header (mobile) */}
          {binCount > 0 && (
            <Link
              to="/admin/recycle-bin"
              className="flex items-center gap-1.5 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-full px-3 py-1.5 hover:bg-red-100 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{binCount} item di Recycle Bin</span>
            </Link>
          )}

          <div className="flex items-center gap-2">
            {/* Dark mode toggle */}
            <button
              onClick={toggleDarkMode}
              className="p-1.5 rounded-lg hover:bg-muted transition-colors"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <Sun className="w-4.5 h-4.5 text-amber-400" />
              ) : (
                <Moon className="w-4.5 h-4.5 text-slate-600" />
              )}
            </button>

            <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-foreground leading-tight">Administrator</p>
              <p className="text-xs text-muted-foreground">admin@dreamcampus.id</p>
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
