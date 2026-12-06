import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  GraduationCap, Menu, X, Sparkles, GitCompare,
  TrendingUp, Home, Building2, BookOpen,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DEFAULT_FLAGS, getFeatureFlags, subscribeFlags } from '@/lib/featureFlags'
import { prefetchRoute } from '@/lib/routePrefetch'
import { cn } from '@/lib/utils'

const ALL_NAV = [
  { href: '/',            label: 'Beranda',     flag: null,          icon: Home },
  { href: '/kampus',      label: 'Kampus',      flag: null,          icon: Building2 },
  { href: '/jurusan',     label: 'Jurusan',     flag: null,          icon: BookOpen },
  { href: '/rekomendasi', label: 'Rekomendasi', flag: 'rekomendasi', icon: Sparkles },
  { href: '/bandingkan',  label: 'Bandingkan',  flag: 'bandingkan',  icon: GitCompare },
  { href: '/prediksi',    label: 'Prediksi',    flag: 'prediksi',    icon: TrendingUp },
]

const BOTTOM_TABS = [
  { href: '/',            label: 'Beranda',     flag: null,          icon: Home },
  { href: '/kampus',      label: 'Kampus',      flag: null,          icon: Building2 },
  { href: '/rekomendasi', label: 'Rekomendasi', flag: 'rekomendasi', icon: Sparkles },
  { href: '/bandingkan',  label: 'Bandingkan',  flag: 'bandingkan',  icon: GitCompare },
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [flags, setFlags]       = useState(DEFAULT_FLAGS)
  const { pathname }            = useLocation()
  const shouldReduceMotion      = useReducedMotion()

  useEffect(() => {
    let mounted = true

    async function loadFlags() {
      const currentFlags = await getFeatureFlags()
      if (mounted) setFlags(currentFlags)
    }

    loadFlags()

    const unsubscribe = subscribeFlags(nextFlags => {
      if (mounted) setFlags({ ...DEFAULT_FLAGS, ...nextFlags })
    })

    return () => {
      mounted = false
      unsubscribe()
    }
  }, [])

  // Tutup sheet otomatis saat route berubah
  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  // Kunci scroll body dan dengarkan Escape saat mobile sheet terbuka
  useEffect(() => {
    if (!menuOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeyDown(e) {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const visibleLinks = ALL_NAV.filter(l => !l.flag || flags[l.flag])
  const visibleBottomTabs = BOTTOM_TABS.filter(t => !t.flag || flags[t.flag])

  return (
    <>
      <header className="sticky top-2 md:top-3 z-50 w-full px-3 sm:px-6 lg:px-8 pointer-events-none">
        <div className="max-w-6xl mx-auto pointer-events-auto rounded-full bg-white/90 backdrop-blur-md border border-border shadow-soft h-14 md:h-16 px-4 md:px-5 flex items-center justify-between gap-3">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
            <div className="w-9 h-9 gradient-primary rounded-xl flex items-center justify-center shadow-soft group-hover:shadow-float transition-shadow">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="font-display font-extrabold text-lg tracking-tight">
              <span className="text-foreground">Dream</span>
              <span className="text-primary">Campus</span>
            </div>
          </Link>

          {/* Desktop Nav (tengah) */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Navigasi utama">
            {visibleLinks.map(link => {
              const active = pathname === link.href
              return (
                <Link
                  key={link.href}
                  to={link.href}
                  onMouseEnter={() => prefetchRoute(link.href)}
                  onFocus={() => prefetchRoute(link.href)}
                  className={cn(
                    'flex items-center gap-1.5 px-3.5 py-2 rounded-full text-small font-medium transition-colors duration-200',
                    active
                      ? 'bg-primary-soft text-primary font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-primary-softer'
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>

          {/* Desktop CTA (kanan) */}
          <div className="hidden md:flex items-center gap-2 flex-shrink-0">
            {flags.rekomendasi && (
              <Button asChild size="sm" className="px-4">
                <Link
                  to="/rekomendasi"
                  onMouseEnter={() => prefetchRoute('/rekomendasi')}
                  onFocus={() => prefetchRoute('/rekomendasi')}
                >
                  <Sparkles className="w-4 h-4" />
                  Cari Kampus
                </Link>
              </Button>
            )}
          </div>

          {/* Mobile menu button (44x44) */}
          <button
            type="button"
            className="md:hidden h-11 w-11 inline-flex items-center justify-center rounded-full text-foreground hover:bg-primary-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setMenuOpen(prev => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-sheet"
            aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Full Sheet */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-nav-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: '100%' }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: '100%' }}
            transition={{ duration: shouldReduceMotion ? 0.15 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden fixed inset-0 z-[60] bg-background flex flex-col"
          >
            {/* Top bar */}
            <div className="h-16 px-4 flex items-center justify-between border-b border-border bg-white">
              <Link to="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5">
                <div className="w-9 h-9 gradient-primary rounded-xl flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-white" />
                </div>
                <span className="font-display font-extrabold text-lg">
                  Dream<span className="text-primary">Campus</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Tutup menu navigasi"
                className="h-11 w-11 inline-flex items-center justify-center rounded-full hover:bg-primary-soft text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Links */}
            <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-1.5" aria-label="Navigasi mobile">
              {visibleLinks.map(link => {
                const Icon = link.icon
                const active = pathname === link.href
                return (
                  <Link
                    key={link.href}
                    to={link.href}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      'flex items-center gap-3 min-h-[48px] px-4 rounded-2xl text-base font-medium transition-colors',
                      active
                        ? 'bg-primary-soft text-primary font-semibold'
                        : 'text-foreground hover:bg-white'
                    )}
                  >
                    {Icon && <Icon className="w-5 h-5 flex-shrink-0" />}
                    {link.label}
                  </Link>
                )
              })}
            </nav>

            {/* Bottom CTA */}
            {flags.rekomendasi && (
              <div
                className="p-4 border-t border-border bg-white"
                style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
              >
                <Button asChild size="lg" className="w-full">
                  <Link to="/rekomendasi" onClick={() => setMenuOpen(false)}>
                    <Sparkles className="w-4 h-4" />
                    Cari Kampus Impian
                  </Link>
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-border shadow-soft"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${visibleBottomTabs.length}, minmax(0, 1fr))` }}
        >
          {visibleBottomTabs.map(tab => {
            const Icon = tab.icon
            const active = pathname === tab.href
            return (
              <Link
                key={tab.href}
                to={tab.href}
                onMouseEnter={() => prefetchRoute(tab.href)}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 min-h-[56px] py-1.5 text-[11px] leading-tight font-medium transition-colors',
                  active ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className={cn('w-5 h-5 flex-shrink-0', active && 'text-primary')} />
                <span className="truncate max-w-full px-1">{tab.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}
