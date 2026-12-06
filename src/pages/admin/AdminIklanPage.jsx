import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Megaphone, Bell, Plus, Pencil, Trash2, Eye, EyeOff,
  Info, CheckCircle2, ExternalLink, Wifi, WifiOff, RefreshCw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent, AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/misc'
import { toast } from '@/components/ui/toast'
import { sanitizeUrl } from '@/lib/security'
import {
  getAdsConfig, setAdsConfig,
  subscribeAdsConfig, invalidateAdsCache, isAdsGlobal,
} from '@/lib/adsManager'
import { cn } from '@/lib/utils'
import { PAGE_OPTIONS, NOTIF_STYLE } from '@/components/admin/iklan/iklanConstants'
import { AdFormDialog } from '@/components/admin/iklan/AdFormDialog'
import { NotifFormDialog } from '@/components/admin/iklan/NotifFormDialog'

function StorageModeBanner({ isGlobal, liveUpdate }) {
  if (isGlobal) {
    return (
      <div className="flex items-start gap-3 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
        <Wifi className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-foreground">
          <p className="font-semibold mb-0.5">Mode Global — Terhubung ke Supabase</p>
          <p className="text-muted-foreground">
            Perubahan iklan & notifikasi akan tersimpan di database dan berlaku di{' '}
            <strong>semua browser dan pengguna</strong> secara real-time.
          </p>
        </div>
        {liveUpdate && (
          <span className="ml-auto flex-shrink-0 inline-flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-full animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Diperbarui
          </span>
        )}
      </div>
    )
  }
  return (
    <div className="flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/25 rounded-2xl">
      <WifiOff className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
      <div className="text-sm text-foreground">
        <p className="font-semibold mb-0.5">Mode Demo — Tanpa Database</p>
        <p className="text-muted-foreground mb-1">
          Perubahan hanya berlaku di <strong>tab yang sama</strong>. Tab lain di browser yang
          sama akan sync via BroadcastChannel.
        </p>
        <p className="text-muted-foreground text-xs">
          Untuk perubahan global, hubungkan Supabase dan jalankan migrasi tabel{' '}
          <code className="font-mono bg-primary-soft text-primary px-1.5 py-0.5 rounded">ads</code> &{' '}
          <code className="font-mono bg-primary-soft text-primary px-1.5 py-0.5 rounded">notifications</code>.
        </p>
      </div>
    </div>
  )
}

function SupabaseSQLHelper() {
  return (
    <Card className="border-border mt-4">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Info className="w-4 h-4 text-primary" />
          Cara Membuat Tabel Global (Supabase)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground mb-3">
          Jalankan SQL migrasi di folder <code className="font-mono">supabase/migrations/</code> agar perubahan iklan & notifikasi berlaku global.
        </p>
      </CardContent>
    </Card>
  )
}

export default function AdminIklanPage() {
  const [ads, setAdsState] = useState([])
  const [notifs, setNotifsState] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [liveUpdate, setLiveUpdate] = useState(false)
  const [adDialog, setAdDialog] = useState({ open: false, item: null })
  const [notifDialog, setNotifDialog] = useState({ open: false, item: null })
  const liveTimer = useRef(null)

  const global = isAdsGlobal()

  async function loadConfig() {
    setLoading(true)
    const { ads: a, notifs: n } = await getAdsConfig({ includeInactive: true })
    setAdsState(a)
    setNotifsState(n)
    setLoading(false)
  }

  useEffect(() => {
    loadConfig()

    const unsub = subscribeAdsConfig(({ ads: newAds, notifs: newNotifs }) => {
      setAdsState(newAds)
      setNotifsState(newNotifs)
      setLiveUpdate(true)
      clearTimeout(liveTimer.current)
      liveTimer.current = setTimeout(() => setLiveUpdate(false), 3000)
      toast({
        title: 'Iklan/Notifikasi Diperbarui',
        description: 'Perubahan dari sesi lain sudah diterapkan.',
      })
    }, { includeInactive: true })

    return () => {
      unsub()
      clearTimeout(liveTimer.current)
    }
  }, [])

  async function persist(newAds, newNotifs) {
    setSaving(true)
    const result = await setAdsConfig(newAds, newNotifs)
    setSaving(false)
    if (!result.success) {
      toast({ title: 'Gagal Menyimpan', description: result.error, variant: 'destructive' })
      return false
    }
    if (result.warning) {
      toast({ title: 'Mode Demo', description: result.warning })
    }
    return true
  }

  async function saveAd(ad) {
    const next = ads.find(a => a.id === ad.id)
      ? ads.map(a => a.id === ad.id ? ad : a)
      : [...ads, ad]
    const ok = await persist(next, notifs)
    if (ok) {
      setAdsState(next)
      toast({ title: 'Tersimpan', description: 'Iklan berhasil disimpan', variant: 'success' })
    }
  }

  async function deleteAd(id) {
    const next = ads.filter(a => a.id !== id)
    const ok = await persist(next, notifs)
    if (ok) {
      setAdsState(next)
      toast({ title: 'Dihapus', description: 'Iklan berhasil dihapus' })
    }
  }

  async function toggleAd(id) {
    const next = ads.map(a => a.id === id ? { ...a, active: !a.active } : a)
    const ok = await persist(next, notifs)
    if (ok) {
      setAdsState(next)
      const ad = next.find(a => a.id === id)
      toast({
        title: ad?.active ? 'Iklan Diaktifkan' : 'Iklan Dinonaktifkan',
        description: global ? 'Berlaku untuk semua pengguna.' : 'Berlaku di browser ini.',
        variant: ad?.active ? 'success' : 'default',
      })
    }
  }

  async function saveNotif(n) {
    const next = notifs.find(x => x.id === n.id)
      ? notifs.map(x => x.id === n.id ? n : x)
      : [...notifs, n]
    const ok = await persist(ads, next)
    if (ok) {
      setNotifsState(next)
      toast({ title: 'Tersimpan', description: 'Notifikasi berhasil disimpan', variant: 'success' })
    }
  }

  async function deleteNotif(id) {
    const next = notifs.filter(n => n.id !== id)
    const ok = await persist(ads, next)
    if (ok) {
      setNotifsState(next)
      toast({ title: 'Dihapus', description: 'Notifikasi berhasil dihapus' })
    }
  }

  async function toggleNotif(id) {
    const next = notifs.map(n => n.id === id ? { ...n, active: !n.active } : n)
    const ok = await persist(ads, next)
    if (ok) {
      setNotifsState(next)
      const n = next.find(x => x.id === id)
      toast({
        title: n?.active ? 'Notifikasi Diaktifkan' : 'Notifikasi Dinonaktifkan',
        description: global ? 'Berlaku untuk semua pengguna.' : 'Berlaku di browser ini.',
        variant: n?.active ? 'success' : 'default',
      })
    }
  }

  async function handleRefresh() {
    invalidateAdsCache()
    await loadConfig()
    toast({ title: 'Data diperbarui dari server', variant: 'success' })
  }

  const activeAds = ads.filter(a => a.active).length
  const activeNotif = notifs.filter(n => n.active).length

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-2xl flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-primary" />Iklan & Notifikasi
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Kelola iklan dan notifikasi yang tampil di halaman publik
          </p>
        </div>
        <div className="flex items-center gap-2">
          {liveUpdate && (
            <span className="inline-flex items-center gap-1.5 text-xs text-primary bg-primary-soft border border-border px-2.5 py-1.5 rounded-full animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              Diperbarui
            </span>
          )}
          <Button variant="outline" size="sm" className="gap-2" onClick={handleRefresh} disabled={loading || saving}>
            <RefreshCw className={cn('w-3.5 h-3.5', (loading || saving) && 'animate-spin')} />
            Refresh
          </Button>
        </div>
      </div>

      <StorageModeBanner isGlobal={global} liveUpdate={liveUpdate} />

      {/* Summary — 2x2 on mobile */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Iklan', val: ads.length, icon: Megaphone },
          { label: 'Iklan Aktif', val: activeAds, icon: Eye },
          { label: 'Total Notif', val: notifs.length, icon: Bell },
          { label: 'Notif Aktif', val: activeNotif, icon: CheckCircle2 },
        ].map(s => (
          <Card key={s.label} className="border-border">
            <CardContent className="p-4">
              <div className="w-9 h-9 rounded-xl bg-primary-soft flex items-center justify-center mb-2">
                <s.icon className="w-4 h-4 text-primary" />
              </div>
              <p className="font-display font-extrabold text-2xl text-foreground">{loading ? '—' : s.val}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {saving && (
        <div className="flex items-center gap-2 text-sm text-primary bg-primary-soft border border-border rounded-2xl px-4 py-2.5">
          <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin flex-shrink-0" />
          Menyimpan perubahan{global ? ' ke Supabase...' : '...'}
        </div>
      )}

      <Tabs defaultValue="iklan">
        <TabsList className="mb-5">
          <TabsTrigger value="iklan" className="gap-2">
            <Megaphone className="w-4 h-4" />Iklan ({loading ? '…' : ads.length})
          </TabsTrigger>
          <TabsTrigger value="notifikasi" className="gap-2">
            <Bell className="w-4 h-4" />Notifikasi ({loading ? '…' : notifs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="iklan">
          <div className="space-y-4">
            <div className="flex justify-between items-center gap-3 flex-wrap">
              <p className="text-sm text-muted-foreground">
                Iklan tampil secara halus dan bisa ditutup oleh pengguna.
                {global && ' Aktif/nonaktif berlaku global.'}
              </p>
              <Button size="sm" className="gap-2" onClick={() => setAdDialog({ open: true, item: null })}>
                <Plus className="w-4 h-4" />Tambah Iklan
              </Button>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <div key={i} className="h-24 bg-primary-soft rounded-2xl animate-pulse" />)}
              </div>
            ) : (
              <AnimatePresence>
                {ads.map(ad => {
                  const typeLabel = { banner: 'Banner', card: 'Card', inline: 'Inline' }[ad.type] || ad.type
                  const pageLabel = PAGE_OPTIONS.find(p => p.value === ad.position)?.label || ad.position
                  return (
                    <motion.div key={ad.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }}>
                      <Card className={cn('border-border transition-all', !ad.active && 'opacity-60 bg-muted/20')}>
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3 sm:gap-4">
                            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold text-white',
                              { blue: 'bg-blue-500', purple: 'bg-indigo-500', emerald: 'bg-emerald-500', amber: 'bg-amber-500' }[ad.color] || 'bg-primary'
                            )}>
                              {ad.type === 'banner' ? '▬' : ad.type === 'card' ? '▪' : '—'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className="font-semibold text-sm text-foreground">{ad.title}</span>
                                <Badge variant="secondary" className="text-xs">{typeLabel}</Badge>
                                <Badge variant="info" className="text-xs">{pageLabel}</Badge>
                                {ad.active
                                  ? <Badge variant="success" className="text-xs">Aktif</Badge>
                                  : <Badge variant="secondary" className="text-xs text-muted-foreground">Nonaktif</Badge>
                                }
                              </div>
                              <p className="text-xs text-muted-foreground truncate">{ad.description}</p>
                              {ad.url && (
                                <a href={sanitizeUrl(ad.url)} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1 mt-0.5 w-fit">
                                  <ExternalLink className="w-3 h-3" />{ad.url.slice(0, 40)}{ad.url.length > 40 && '...'}
                                </a>
                              )}
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <Button
                                variant="ghost" size="icon" className="h-9 w-9"
                                onClick={() => toggleAd(ad.id)}
                                disabled={saving}
                                title={ad.active ? 'Nonaktifkan' : 'Aktifkan'}
                              >
                                {ad.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </Button>
                              <Button
                                variant="ghost" size="icon" className="h-9 w-9 hover:text-primary"
                                onClick={() => setAdDialog({ open: true, item: ad })}
                                disabled={saving}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-9 w-9 hover:text-red-500" disabled={saving}>
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Hapus Iklan?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Iklan &ldquo;<strong>{ad.title}</strong>&rdquo; akan dihapus permanen
                                      {global && ' dari database dan tidak tampil di semua browser'}.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Batal</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => deleteAd(ad.id)} className="bg-red-500 hover:bg-red-600 text-white">Hapus</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            )}

            {!loading && ads.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-border rounded-3xl">
                <Megaphone className="w-10 h-10 text-primary/40 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">Belum ada iklan. Tambahkan iklan pertama.</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="notifikasi">
          <div className="space-y-4">
            <div className="flex justify-between items-center gap-3 flex-wrap">
              <p className="text-sm text-muted-foreground">
                Notifikasi tampil sebagai bar tipis di atas konten.
                {global && ' Aktif/nonaktif berlaku global.'}
              </p>
              <Button size="sm" className="gap-2" onClick={() => setNotifDialog({ open: true, item: null })}>
                <Plus className="w-4 h-4" />Tambah Notifikasi
              </Button>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <div key={i} className="h-20 bg-primary-soft rounded-2xl animate-pulse" />)}
              </div>
            ) : (
              <AnimatePresence>
                {notifs.map(n => {
                  const s = NOTIF_STYLE[n.type] || NOTIF_STYLE.info
                  const Icon = s.icon
                  const pageLabel = PAGE_OPTIONS.find(p => p.value === n.position)?.label || n.position
                  return (
                    <motion.div key={n.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }}>
                      <Card className={cn('border-border transition-all', !n.active && 'opacity-60 bg-muted/20')}>
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3 sm:gap-4">
                            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', s.bg)}>
                              <Icon className={cn('w-5 h-5', s.color)} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className="font-semibold text-sm text-foreground">{n.title}</span>
                                <Badge variant="secondary" className="text-xs capitalize">{n.type}</Badge>
                                <Badge variant="info" className="text-xs">{pageLabel}</Badge>
                                {n.dismissable && <Badge variant="secondary" className="text-xs">Bisa ditutup</Badge>}
                                {n.active
                                  ? <Badge variant="success" className="text-xs">Aktif</Badge>
                                  : <Badge variant="secondary" className="text-xs text-muted-foreground">Nonaktif</Badge>
                                }
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <Button
                                variant="ghost" size="icon" className="h-9 w-9"
                                onClick={() => toggleNotif(n.id)}
                                disabled={saving}
                                title={n.active ? 'Nonaktifkan' : 'Aktifkan'}
                              >
                                {n.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </Button>
                              <Button
                                variant="ghost" size="icon" className="h-9 w-9 hover:text-primary"
                                onClick={() => setNotifDialog({ open: true, item: n })}
                                disabled={saving}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-9 w-9 hover:text-red-500" disabled={saving}>
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Hapus Notifikasi?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Notifikasi &ldquo;<strong>{n.title}</strong>&rdquo; akan dihapus permanen
                                      {global && ' dari database dan tidak tampil di semua browser'}.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Batal</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => deleteNotif(n.id)} className="bg-red-500 hover:bg-red-600 text-white">Hapus</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            )}

            {!loading && notifs.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-border rounded-3xl">
                <Bell className="w-10 h-10 text-primary/40 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">Belum ada notifikasi.</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {!global && <SupabaseSQLHelper />}

      <AdFormDialog
        open={adDialog.open}
        onClose={() => setAdDialog({ open: false, item: null })}
        initial={adDialog.item}
        onSave={saveAd}
      />
      <NotifFormDialog
        open={notifDialog.open}
        onClose={() => setNotifDialog({ open: false, item: null })}
        initial={notifDialog.item}
        onSave={saveNotif}
      />
    </div>
  )
}
