import { useState, useEffect, useCallback } from 'react'
import { AnimatePresence } from 'framer-motion'
import {
  Trash2, RotateCcw, Trash, Building2, BookOpen,
  Info, Search, X, TriangleAlert, ShieldAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/misc'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/misc'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/lib/AuthContext'
import { PERMISSIONS } from '@/lib/rbac'
import { getSafeErrorMessage } from '@/lib/security'
import {
  getBinItems,
  restoreFromBin,
  permanentDeleteFromBin,
  emptyRecycleBin,
  emptyBinByType,
  daysUntilExpiry,
  EXPIRE_DAYS_CONST,
} from '@/lib/recycleBin'
import BinItemCard from '@/components/admin/recycle-bin/BinItemCard'
import BulkActionBar from '@/components/admin/recycle-bin/BulkActionBar'
import { EmptyBinState, EmptySearchState } from '@/components/admin/recycle-bin/BinEmptyStates'

export default function AdminRecycleBinPage() {
  const { hasPermission } = useAuth()
  const canDelete = hasPermission(PERMISSIONS.RECYCLE_DELETE)

  const [items, setItems]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [activeTab, setActiveTab] = useState('all')
  const [search, setSearch]       = useState('')
  const [selected, setSelected]   = useState([])

  const [confirmDelete, setConfirmDelete] = useState({ open: false, item: null })
  const [confirmEmpty, setConfirmEmpty]   = useState({ open: false, type: null })
  const [confirmBulk, setConfirmBulk]     = useState({ open: false, action: null })
  const [processing, setProcessing]       = useState(false)

  const loadItems = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getBinItems()
      setItems(data)
    } catch (err) {
      toast({
        title: 'Gagal Memuat',
        description: getSafeErrorMessage(err, 'Gagal memuat data Recycle Bin.'),
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadItems()
    window.addEventListener('dc-recycle-bin-changed', loadItems)
    return () => window.removeEventListener('dc-recycle-bin-changed', loadItems)
  }, [loadItems])

  const filterList = useCallback((list) => {
    if (!search.trim()) return list
    const q = search.toLowerCase()
    return list.filter(i =>
      i.label.toLowerCase().includes(q) ||
      (i.meta || '').toLowerCase().includes(q)
    )
  }, [search])

  const campusItems = items.filter(i => i.type === 'campus')
  const majorItems  = items.filter(i => i.type === 'major')
  const allFiltered = filterList(items)
  const campusFiltered = filterList(campusItems)
  const majorFiltered  = filterList(majorItems)

  const soonExpiring = items.filter(i => daysUntilExpiry(i.deletedAt) <= 3).length
  const totalCount   = items.length

  function toggleSelect(item) {
    setSelected(prev => {
      const exists = prev.some(s => s.id === item.id && s.type === item.type)
      if (exists) return prev.filter(s => !(s.id === item.id && s.type === item.type))
      return [...prev, item]
    })
  }

  async function handleRestoreOne(item) {
    setProcessing(true)
    try {
      const { error } = await restoreFromBin(item.id, item.type)
      if (error) throw error
      setSelected(prev => prev.filter(s => !(s.id === item.id && s.type === item.type)))
      toast({
        title: 'Berhasil Dipulihkan',
        description: `${item.label} berhasil dipulihkan`,
        variant: 'success',
      })
      await loadItems()
    } catch (err) {
      toast({
        title: 'Gagal Memulihkan',
        description: getSafeErrorMessage(err, 'Gagal memulihkan item. Pastikan kampus terkait masih aktif.'),
        variant: 'destructive',
      })
    } finally {
      setProcessing(false)
    }
  }

  async function handleRestoreBulk() {
    setProcessing(true)
    let success = 0
    let failed = 0
    for (const item of selected) {
      const { error } = await restoreFromBin(item.id, item.type)
      if (error) failed++
      else success++
    }
    setProcessing(false)
    setConfirmBulk({ open: false, action: null })
    setSelected([])
    await loadItems()

    if (success > 0) {
      toast({
        title: `${success} item dipulihkan`,
        description: failed > 0 ? `${failed} item gagal dipulihkan` : 'Semua item berhasil dipulihkan',
        variant: failed > 0 ? 'default' : 'success',
      })
    } else {
      toast({
        title: 'Gagal memulihkan',
        description: 'Tidak ada item yang berhasil dipulihkan.',
        variant: 'destructive',
      })
    }
  }

  async function confirmPermanentDelete() {
    if (!confirmDelete.item) return
    setProcessing(true)
    try {
      const { error } = await permanentDeleteFromBin(confirmDelete.item.id, confirmDelete.item.type)
      if (error) throw error
      setSelected(prev => prev.filter(s => !(s.id === confirmDelete.item.id && s.type === confirmDelete.item.type)))
      toast({ title: 'Dihapus Permanen', description: `${confirmDelete.item.label} dihapus permanen` })
      setConfirmDelete({ open: false, item: null })
      await loadItems()
    } catch (err) {
      toast({
        title: 'Gagal Menghapus',
        description: getSafeErrorMessage(err, 'Hanya admin yang dapat menghapus item secara permanen.'),
        variant: 'destructive',
      })
    } finally {
      setProcessing(false)
    }
  }

  async function confirmBulkDelete() {
    setProcessing(true)
    let deleted = 0
    for (const item of selected) {
      const { error } = await permanentDeleteFromBin(item.id, item.type)
      if (!error) deleted++
    }
    setProcessing(false)
    setConfirmBulk({ open: false, action: null })
    setSelected([])
    await loadItems()
    toast({ title: `${deleted} item dihapus permanen` })
  }

  async function confirmEmptyBin() {
    setProcessing(true)
    try {
      const { error } = confirmEmpty.type
        ? await emptyBinByType(confirmEmpty.type)
        : await emptyRecycleBin()
      if (error) throw error
      setSelected([])
      setConfirmEmpty({ open: false, type: null })
      toast({ title: 'Recycle Bin Dikosongkan' })
      await loadItems()
    } catch (err) {
      toast({
        title: 'Gagal Mengosongkan',
        description: getSafeErrorMessage(err, 'Gagal mengosongkan Recycle Bin.'),
        variant: 'destructive',
      })
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-2xl flex items-center gap-2.5">
            <Trash2 className="w-6 h-6 text-red-500" />
            Recycle Bin
            {totalCount > 0 && (
              <Badge className="bg-red-100 text-red-700 border border-red-200 text-xs font-bold">
                {totalCount} item
              </Badge>
            )}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Data yang dihapus disimpan selama {EXPIRE_DAYS_CONST} hari sebelum dihapus permanen
          </p>
        </div>
        {canDelete && totalCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="gap-2 text-red-500 border-red-500/30 hover:bg-red-500/10"
            onClick={() => setConfirmEmpty({ open: true, type: null })}
          >
            <Trash className="w-3.5 h-3.5" /> Kosongkan Semua
          </Button>
        )}
      </div>

      {/* Warning expiring */}
      {soonExpiring > 0 && (
        <div className="flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/25 rounded-2xl">
          <TriangleAlert className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-foreground">
            <span className="font-semibold">{soonExpiring} item</span> akan kedaluwarsa dalam 3 hari ke depan. Pulihkan sebelum terhapus permanen.
          </div>
        </div>
      )}

      {/* Search */}
      {totalCount > 0 && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari di Recycle Bin..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={v => { setActiveTab(v); setSelected([]) }}>
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <TabsList>
            <TabsTrigger value="all" className="gap-2">
              Semua <Badge variant="secondary" className="text-xs px-1.5 py-0">{totalCount}</Badge>
            </TabsTrigger>
            <TabsTrigger value="campus" className="gap-2">
              <Building2 className="w-3.5 h-3.5" /> Kampus
              <Badge variant="secondary" className="text-xs px-1.5 py-0">{campusItems.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="major" className="gap-2">
              <BookOpen className="w-3.5 h-3.5" /> Jurusan
              <Badge variant="secondary" className="text-xs px-1.5 py-0">{majorItems.length}</Badge>
            </TabsTrigger>
          </TabsList>

          {canDelete && activeTab !== 'all' && (activeTab === 'campus' ? campusItems : majorItems).length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 text-red-500 hover:bg-red-500/10 hover:text-red-500 text-xs"
              onClick={() => setConfirmEmpty({ open: true, type: activeTab })}
            >
              <Trash className="w-3.5 h-3.5" />
              Kosongkan {activeTab === 'campus' ? 'Kampus' : 'Jurusan'}
            </Button>
          )}
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Memuat Recycle Bin...</div>
        ) : (
          <>
            <TabsContent value="all">
              {totalCount === 0 ? (
                <EmptyBinState type={null} />
              ) : allFiltered.length === 0 ? (
                <EmptySearchState onReset={() => setSearch('')} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <AnimatePresence mode="popLayout">
                    {allFiltered.map(item => (
                      <BinItemCard
                        key={`${item.type}-${item.id}`}
                        item={item}
                        selected={selected.some(s => s.id === item.id && s.type === item.type)}
                        onSelect={toggleSelect}
                        onRestore={handleRestoreOne}
                        onDelete={i => setConfirmDelete({ open: true, item: i })}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </TabsContent>

            <TabsContent value="campus">
              {campusItems.length === 0 ? (
                <EmptyBinState type="campus" />
              ) : campusFiltered.length === 0 ? (
                <EmptySearchState onReset={() => setSearch('')} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <AnimatePresence mode="popLayout">
                    {campusFiltered.map(item => (
                      <BinItemCard
                        key={`${item.type}-${item.id}`}
                        item={item}
                        selected={selected.some(s => s.id === item.id && s.type === item.type)}
                        onSelect={toggleSelect}
                        onRestore={handleRestoreOne}
                        onDelete={i => setConfirmDelete({ open: true, item: i })}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </TabsContent>

            <TabsContent value="major">
              {majorItems.length === 0 ? (
                <EmptyBinState type="major" />
              ) : majorFiltered.length === 0 ? (
                <EmptySearchState onReset={() => setSearch('')} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <AnimatePresence mode="popLayout">
                    {majorFiltered.map(item => (
                      <BinItemCard
                        key={`${item.type}-${item.id}`}
                        item={item}
                        selected={selected.some(s => s.id === item.id && s.type === item.type)}
                        onSelect={toggleSelect}
                        onRestore={handleRestoreOne}
                        onDelete={i => setConfirmDelete({ open: true, item: i })}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </TabsContent>
          </>
        )}
      </Tabs>

      <div className="flex items-start gap-2.5 p-3.5 bg-card border border-border rounded-2xl text-xs text-muted-foreground">
        <Info className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
        <p>Memulihkan kampus tidak otomatis memulihkan jurusannya; pulihkan jurusan secara terpisah setelah kampusnya dipulihkan.</p>
      </div>

      <AnimatePresence>
        <BulkActionBar
          selected={selected}
          onRestore={() => setConfirmBulk({ open: true, action: 'restore' })}
          onDelete={() => setConfirmBulk({ open: true, action: 'delete' })}
          onClear={() => setSelected([])}
        />
      </AnimatePresence>

      {/* Confirm permanent delete single item */}
      <AlertDialog open={confirmDelete.open} onOpenChange={v => !v && setConfirmDelete({ open: false, item: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <Trash className="w-4 h-4" /> Hapus Permanen?
            </AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{confirmDelete.item?.label}</strong> akan dihapus permanen dari database dan tidak dapat dipulihkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPermanentDelete} disabled={processing} className="bg-red-600 hover:bg-red-700">
              Hapus Permanen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm empty bin */}
      <AlertDialog open={confirmEmpty.open} onOpenChange={v => !v && setConfirmEmpty({ open: false, type: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <ShieldAlert className="w-4 h-4" /> Kosongkan Recycle Bin?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Semua item {confirmEmpty.type ? (confirmEmpty.type === 'campus' ? 'kampus' : 'jurusan') : ''} di Recycle Bin akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={confirmEmptyBin} disabled={processing} className="bg-red-600 hover:bg-red-700">
              Kosongkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm bulk action */}
      <AlertDialog open={confirmBulk.open} onOpenChange={v => !v && setConfirmBulk({ open: false, action: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmBulk.action === 'restore'
                ? <span className="flex items-center gap-2 text-emerald-700"><RotateCcw className="w-4 h-4" /> Pulihkan {selected.length} Item?</span>
                : <span className="flex items-center gap-2 text-red-600"><Trash className="w-4 h-4" /> Hapus Permanen {selected.length} Item?</span>}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmBulk.action === 'restore'
                ? `${selected.length} item akan dipulihkan ke daftar aktif.`
                : `${selected.length} item akan dihapus secara permanen dan tidak bisa dipulihkan.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmBulk.action === 'restore' ? handleRestoreBulk : confirmBulkDelete}
              disabled={processing}
              className={confirmBulk.action === 'restore' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}
            >
              {confirmBulk.action === 'restore' ? 'Pulihkan Semua' : 'Hapus Permanen'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
