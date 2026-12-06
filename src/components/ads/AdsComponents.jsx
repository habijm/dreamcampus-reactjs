import { useState, useEffect } from 'react'
import { X, ExternalLink, Info, AlertTriangle, CheckCircle2, Zap, ChevronRight } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import { isSafeUrl, sanitizeUrl } from '@/lib/security'

// ─── Color configs (seragam nuansa biru-putih lembut) ──────────────
const SOFT_AD_THEME = {
  bg: 'bg-primary-softer',
  border: 'border-border',
  text: 'text-foreground',
  sub: 'text-muted-foreground',
  btn: 'gradient-primary hover:opacity-95',
  icon: 'bg-primary-soft text-primary',
}

const AD_COLORS = {
  blue:    SOFT_AD_THEME,
  purple:  SOFT_AD_THEME,
  emerald: SOFT_AD_THEME,
  amber:   SOFT_AD_THEME,
}

const NOTIF_STYLES = {
  info:    { bg: 'bg-blue-50',   border: 'border-blue-200',   text: 'text-blue-900',  icon: Info,            iconColor: 'text-blue-500'   },
  warning: { bg: 'bg-amber-50',  border: 'border-amber-200',  text: 'text-amber-900', icon: AlertTriangle,   iconColor: 'text-amber-500'  },
  success: { bg: 'bg-emerald-50',border: 'border-emerald-200',text: 'text-emerald-900',icon: CheckCircle2,   iconColor: 'text-emerald-500'},
  urgent:  { bg: 'bg-red-50',    border: 'border-red-300',    text: 'text-red-900',   icon: Zap,             iconColor: 'text-red-500'    },
}

// ─── Dismissed notifications (per browser) ─────────────────────────
const DISMISSED_KEY = 'dc_dismissed_notifs_v4'

function getDismissedLocal() {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(item => typeof item === 'string')
  } catch {
    return []
  }
}

function dismissLocal(id) {
  if (typeof id !== 'string' || !id) return
  try {
    const list = getDismissedLocal()
    if (!list.includes(id)) {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify([...list, id]))
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

// ─── Hook: load ads & notifs dari adsManager (Supabase) ─────────────
function useAdsConfig() {
  const [ads, setAds]       = useState([])
  const [notifs, setNotifs] = useState([])

  useEffect(() => {
    let mounted = true
    let unsub = () => {}

    async function load() {
      try {
        const mod = await import('@/lib/adsManager')
        if (!mounted) return
        const { ads: a, notifs: n } = await mod.getAdsConfig()
        if (!mounted) return
        setAds(a || [])
        setNotifs(n || [])

        unsub = mod.subscribeAdsConfig(({ ads: newA, notifs: newN }) => {
          if (!mounted) return
          setAds(newA || [])
          setNotifs(newN || [])
        })
      } catch (e) {
        if (import.meta.env.DEV) console.warn('[AdsComponents] Gagal load ads config:', e)
      }
    }

    load()
    return () => { mounted = false; unsub() }
  }, [])

  return { ads, notifs }
}

// ─── Notification Bar (top of page) ───────────────────────────────
export function NotificationBar({ page = 'all' }) {
  const { notifs }            = useAdsConfig()
  const [dismissed, setDismissed] = useState(() => getDismissedLocal())

  const visible = notifs.filter(
    n => n.active && (n.position === 'all' || n.position === page) && !dismissed.includes(n.id)
  )

  if (!visible.length) return null

  return (
    <div className="space-y-1.5">
      <AnimatePresence>
        {visible.map(notif => {
          const s = NOTIF_STYLES[notif.type] || NOTIF_STYLES.info
          const Icon = s.icon
          return (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, y: -12, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -8, height: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className={cn("flex items-start gap-3 px-4 py-3 border-b text-sm", s.bg, s.border, s.text)}>
                <Icon className={cn("w-4 h-4 flex-shrink-0 mt-0.5", s.iconColor)} />
                <div className="flex-1 min-w-0">
                  <span className="font-semibold">{notif.title} </span>
                  <span className="opacity-90">{notif.message}</span>
                  {notif.link && isSafeUrl(notif.link, { allowRelative: true }) && (() => {
                    const safeHref = sanitizeUrl(notif.link, { allowRelative: true })
                    const isExternal = /^https?:/i.test(safeHref)
                    return (
                      <a
                        href={safeHref}
                        {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className="ml-2 underline font-semibold hover:opacity-80 inline-flex items-center gap-0.5"
                      >
                        {notif.linkText}<ChevronRight className="w-3 h-3" />
                      </a>
                    )
                  })()}
                </div>
                {notif.dismissable && (
                  <button
                    type="button"
                    onClick={() => {
                      dismissLocal(notif.id)
                      setDismissed(getDismissedLocal())
                    }}
                    className="flex-shrink-0 w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-black/5 transition-colors -my-2"
                    aria-label="Tutup notifikasi"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

// ─── Banner Ad (horizontal, below header) ─────────────────────────
export function AdBanner({ page = 'all' }) {
  const { ads }             = useAdsConfig()
  const [closed, setClosed]       = useState(false)
  const [currentAdId, setCurrentAdId] = useState(null)

  const match = ads.find(
    a => a.active && a.type === 'banner' && (a.position === 'all' || a.position === page)
  )

  // Reset "closed" jika iklan berubah (admin update)
  useEffect(() => {
    if (match && match.id !== currentAdId) {
      setCurrentAdId(match.id)
      setClosed(false)
    }
  }, [match?.id])

  if (!match || closed) return null
  const c = AD_COLORS[match.color] || AD_COLORS.blue

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8, height: 0 }}
        transition={{ duration: 0.35 }}
        className={cn("border-b", c.bg, c.border)}
      >
        <div className="container mx-auto px-4 py-2.5 flex items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex-shrink-0">Iklan</span>
          <div className="flex-1 flex items-center gap-2 flex-wrap min-w-0">
            <span className={cn("font-semibold text-sm truncate", c.text)}>{match.title}</span>
            <span className={cn("text-xs hidden sm:block truncate", c.sub)}>{match.description}</span>
          </div>
          <a
            href={sanitizeUrl(match.url)}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className={cn("flex-shrink-0 flex items-center gap-1 text-xs font-semibold text-white px-3 py-1.5 rounded-lg transition-colors", c.btn)}
          >
            {match.cta} <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={() => setClosed(true)}
            className={cn("flex-shrink-0 w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-primary-soft transition-colors -my-2", c.text)}
            aria-label="Tutup iklan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

// ─── Card Ad (inline in content) ──────────────────────────────────
export function AdCard({ page = 'all', className }) {
  const { ads }             = useAdsConfig()
  const [closed, setClosed]       = useState(false)
  const [currentAdId, setCurrentAdId] = useState(null)

  const match = ads.find(
    a => a.active && a.type === 'card' && (a.position === 'all' || a.position === page)
  )

  useEffect(() => {
    if (match && match.id !== currentAdId) {
      setCurrentAdId(match.id)
      setClosed(false)
    }
  }, [match?.id])

  if (!match || closed) return null
  const c = AD_COLORS[match.color] || AD_COLORS.blue

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.35 }}
        className={cn("relative rounded-2xl border-2 p-4", c.bg, c.border, className)}
      >
        <span className="absolute top-3 right-12 text-caption font-semibold uppercase tracking-wider text-muted-foreground">Iklan</span>
        <button
          type="button"
          onClick={() => setClosed(true)}
          className={cn("absolute top-1.5 right-1.5 w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-primary-soft transition-colors", c.text)}
          aria-label="Tutup iklan"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="flex items-start gap-3">
          <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0", c.icon)}>
            <Zap className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0 pr-2">
            <p className={cn("font-semibold text-sm mb-0.5", c.text)}>{match.title}</p>
            <p className={cn("text-xs leading-relaxed mb-2", c.sub)}>{match.description}</p>
            <a
              href={sanitizeUrl(match.url)}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={cn("inline-flex items-center gap-1 text-xs font-bold text-white px-3 py-1.5 rounded-lg transition-colors", c.btn)}
            >
              {match.cta} <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

// ─── Inline Ad (between content rows) ─────────────────────────────
export function AdInline({ page = 'all', className }) {
  const { ads }             = useAdsConfig()
  const [closed, setClosed]       = useState(false)
  const [currentAdId, setCurrentAdId] = useState(null)

  const match = ads.find(
    a => a.active && a.type === 'inline' && (a.position === 'all' || a.position === page)
  )

  useEffect(() => {
    if (match && match.id !== currentAdId) {
      setCurrentAdId(match.id)
      setClosed(false)
    }
  }, [match?.id])

  if (!match || closed) return null
  const c = AD_COLORS[match.color] || AD_COLORS.blue

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, height: 0 }}
        className={cn("flex items-center gap-3 px-4 py-3 rounded-xl border", c.bg, c.border, className)}
      >
        <span className="text-[9px] font-bold uppercase tracking-widest opacity-30 flex-shrink-0">Iklan</span>
        <div className="flex-1 min-w-0">
          <span className={cn("font-semibold text-xs", c.text)}>{match.title} </span>
          <span className={cn("text-xs opacity-80 hidden sm:inline", c.sub)}>{match.description}</span>
        </div>
        <a
          href={sanitizeUrl(match.url)}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className={cn("flex-shrink-0 text-xs font-bold text-white px-2.5 py-1 rounded-lg transition-colors", c.btn)}
        >
          {match.cta}
        </a>
        <button
          type="button"
          onClick={() => setClosed(true)}
          className={cn("flex-shrink-0 w-11 h-11 inline-flex items-center justify-center rounded-full hover:bg-primary-soft transition-colors -my-2", c.text)}
          aria-label="Tutup"
        >
          <X className="w-4 h-4" />
        </button>
      </motion.div>
    </AnimatePresence>
  )
}
