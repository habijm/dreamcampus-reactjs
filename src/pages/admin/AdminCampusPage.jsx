import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, Pencil, Trash2, Search, Upload,
  Building2, MapPin, Trash, MoreVertical,
} from 'lucide-react'
import { deleteCampus, deleteAllCampuses } from '@/lib/services'
import { useCampusesQuery } from '@/hooks/useCampusQueries'
import { getSafeErrorMessage } from '@/lib/security'
import { usePagination, TablePerPageSelector, PaginationBar } from '@/hooks/usePagination'
import { useDebounce } from '@/hooks/useDebounce'
import { getAccreditationColor } from '@/lib/utils'
import { useAuth } from '@/lib/AuthContext'
import { PERMISSIONS } from '@/lib/rbac'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Skeleton,
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/misc'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { CampusFormPanel } from '@/components/admin/campus/CampusFormPanel'
import { DeleteAllDialog } from '@/components/admin/campus/DeleteAllDialog'

function EmptyState({ onAdd }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-3xl bg-primary-soft border border-border flex items-center justify-center">
          <Building2 className="w-12 h-12 text-primary/60" />
        </div>
        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center shadow-sm">
          <span className="text-xs font-bold text-primary">0</span>
        </div>
      </div>
      <h3 className="font-display font-bold text-xl mb-2">Belum Ada Data Kampus</h3>
      <p className="text-muted-foreground text-sm max-w-xs leading-relaxed mb-8">
        Database kampus masih kosong. Tambahkan kampus pertama atau import dari file.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <Button onClick={onAdd} className="gap-2">
          <Plus className="w-4 h-4" /> Tambah Kampus Pertama
        </Button>
        <Button asChild variant="outline" className="gap-2">
          <Link to="/admin/import"><Upload className="w-4 h-4" /> Import dari File</Link>
        </Button>
      </div>
    </div>
  )
}

function FilterEmptyState({ onReset }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary-soft flex items-center justify-center mb-4">
        <Search className="w-8 h-8 text-primary" />
      </div>
      <h3 className="font-display font-bold text-lg mb-1">Tidak Ada Kampus yang Cocok</h3>
      <p className="text-muted-foreground text-sm mb-5">
        Coba ubah kata kunci pencarian atau reset filter.
      </p>
      <Button variant="outline" size="sm" onClick={onReset}>Reset Filter</Button>
    </div>
  )
}

export default function AdminCampusPage() {
  const { hasPermission } = useAuth()
  const canCreate = hasPermission(PERMISSIONS.CAMPUS_CREATE)
  const canUpdate = hasPermission(PERMISSIONS.CAMPUS_UPDATE)
  const canDelete = hasPermission(PERMISSIONS.CAMPUS_DELETE)
  const canDeleteAll = hasPermission(PERMISSIONS.CAMPUS_DELETE_ALL)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [typeFilter, setTypeFilter] = useState('all')
  const [accrFilter, setAccrFilter] = useState('any')

  const [panelOpen, setPanelOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [openMenuId, setOpenMenuId] = useState(null)

  const [deleteAllOpen, setDeleteAllOpen] = useState(false)
  const [deletingAll, setDeletingAll] = useState(false)

  const hasFilter = search || typeFilter !== 'all' || accrFilter !== 'any'

  const [serverData, setServerData] = useState([])
  const [serverTotal, setServerTotal] = useState(0)

  const { page, setPage, perPage, changePerPage, totalItems, totalPages, pageData, start, end } =
    usePagination({ data: serverData, defaultPerPage: 10, storageKey: 'admin-campus', serverTotal })

  const { data: queryRes, isLoading: loading, refetch: load } = useCampusesQuery({
    page,
    perPage,
    search: debouncedSearch,
    type: typeFilter,
    accreditation: accrFilter,
  })

  useEffect(() => {
    if (queryRes) {
      setServerData(queryRes.data || [])
      setServerTotal(queryRes.count || 0)
    }
  }, [queryRes])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, typeFilter, accrFilter, setPage])

  const campuses = serverData
  const filtered = serverData

  function openAdd() {
    setEditTarget(null)
    setPanelOpen(true)
  }

  function openEdit(campus) {
    setOpenMenuId(null)
    setEditTarget({ ...campus })
    setPanelOpen(true)
  }

  function closePanel() {
    setPanelOpen(false)
    setTimeout(() => setEditTarget(null), 300)
  }

  function resetFilter() {
    setSearch('')
    setTypeFilter('all')
    setAccrFilter('any')
  }

  async function handleDelete(campus) {
    if (!campus) return
    try {
      const { error } = await deleteCampus(campus.id)
      if (error) throw error
      await load()
      toast({ title: 'Dipindahkan ke Recycle Bin', description: `${campus.name} bisa dipulihkan dari Recycle Bin`, variant: 'success' })
    } catch (err) {
      toast({ title: 'Gagal menghapus', description: getSafeErrorMessage(err, 'Gagal menghapus kampus. Coba lagi.'), variant: 'destructive' })
    } finally {
      setDeleteTarget(null)
    }
  }

  async function handleDeleteAll() {
    setDeletingAll(true)
    try {
      const { error } = await deleteAllCampuses()
      if (error) throw error
      await load()
      setDeleteAllOpen(false)
      toast({ title: 'Semua Kampus Dipindahkan ke Recycle Bin', description: `${campuses.length} kampus bisa dipulihkan`, variant: 'success' })
    } catch (err) {
      toast({ title: 'Gagal', description: getSafeErrorMessage(err, 'Terjadi kesalahan saat menghapus semua kampus.'), variant: 'destructive' })
    } finally {
      setDeletingAll(false)
    }
  }

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl">Manajemen Kampus</h1>
          <p className="text-muted-foreground text-sm mt-1">Kelola data kampus IT yang tersedia</p>
        </div>
        <div className="flex items-center gap-2">
          {canDeleteAll && campuses.length > 0 && (
            <Button variant="outline" size="sm"
              className="gap-2 text-red-500 border-red-500/30 hover:bg-red-500/10"
              onClick={() => setDeleteAllOpen(true)}>
              <Trash className="w-3.5 h-3.5" /> Hapus Semua
            </Button>
          )}
          {canCreate && (
            <Button onClick={openAdd} className="gap-2">
              <Plus className="w-4 h-4" /> Tambah Kampus
            </Button>
          )}
        </div>
      </div>

      {/* Card + Table / Mobile Cards */}
      <Card className="border-border">
        {(campuses.length > 0 || hasFilter) && (
          <div className="p-4 border-b border-border">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Cari kampus..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-10" />
              </div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-36 h-10"><SelectValue placeholder="Jenis" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Jenis</SelectItem>
                  <SelectItem value="Negeri">Negeri</SelectItem>
                  <SelectItem value="Swasta">Swasta</SelectItem>
                </SelectContent>
              </Select>
              <Select value={accrFilter} onValueChange={setAccrFilter}>
                <SelectTrigger className="w-36 h-10"><SelectValue placeholder="Akreditasi" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Semua Akreditasi</SelectItem>
                  <SelectItem value="Unggul">Unggul</SelectItem>
                  <SelectItem value="Baik Sekali">Baik Sekali</SelectItem>
                  <SelectItem value="A">A</SelectItem>
                  <SelectItem value="B">B</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2 ml-auto">
                <TablePerPageSelector value={perPage} onChange={changePerPage} />
                <Badge variant="secondary" className="whitespace-nowrap">{totalItems} kampus</Badge>
              </div>
            </div>
          </div>
        )}

        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-2xl" />)}
            </div>
          ) : campuses.length === 0 ? (
            <EmptyState onAdd={openAdd} />
          ) : filtered.length === 0 ? (
            <FilterEmptyState onReset={resetFilter} />
          ) : (
            <>
              {/* Mobile card list (< 768px) */}
              <div className="md:hidden divide-y divide-border">
                {pageData.map(campus => (
                  <div key={campus.id} className="p-4 flex items-start gap-3 relative">
                    <div className="w-10 h-10 bg-primary-soft text-primary rounded-2xl flex items-center justify-center text-xs font-bold flex-shrink-0">
                      {campus.short_name?.slice(0, 3) || campus.name?.slice(0, 2) || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{campus.name}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 text-primary/70 flex-shrink-0" />
                        {campus.location}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold border ${getAccreditationColor(campus.accreditation)}`}>
                          {campus.accreditation}
                        </span>
                        <Badge variant="secondary" className="text-[11px]">
                          {campus.type}
                        </Badge>
                        {campus.featured && (
                          <Badge variant="success" className="text-[11px]">Unggulan</Badge>
                        )}
                      </div>
                    </div>
                    {(canUpdate || canDelete) && (
                      <div className="relative flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Aksi ${campus.name}`}
                          onClick={() => setOpenMenuId(openMenuId === campus.id ? null : campus.id)}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                        {openMenuId === campus.id && (
                          <div className="absolute right-0 top-11 z-20 w-36 bg-card border border-border rounded-2xl shadow-float p-1.5 space-y-1">
                            {canUpdate && (
                              <button
                                type="button"
                                onClick={() => openEdit(campus)}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl hover:bg-primary-soft hover:text-primary text-left"
                              >
                                <Pencil className="w-3.5 h-3.5" /> Edit
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => { setOpenMenuId(null); setDeleteTarget(campus) }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl hover:bg-red-500/10 text-red-500 text-left"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Hapus
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop table (>= 768px) */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader className="sticky top-0 bg-card/95 backdrop-blur z-10">
                    <TableRow className="bg-primary-softer/70 hover:bg-primary-softer/70">
                      <TableHead>Kampus</TableHead>
                      <TableHead>Lokasi</TableHead>
                      <TableHead>Akreditasi</TableHead>
                      <TableHead className="hidden lg:table-cell">Jenis</TableHead>
                      <TableHead className="hidden lg:table-cell">Unggulan</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageData.map(campus => (
                      <TableRow key={campus.id} className="even:bg-primary-softer/30 hover:bg-primary-soft/50 transition-colors">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-primary-soft text-primary rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0">
                              {campus.short_name?.slice(0, 3) || campus.name?.slice(0, 2) || '?'}
                            </div>
                            <div>
                              <p className="font-semibold text-sm text-foreground">{campus.name}</p>
                              <p className="text-xs text-muted-foreground">{campus.short_name}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-primary/70 flex-shrink-0" />
                            {campus.location}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${getAccreditationColor(campus.accreditation)}`}>
                            {campus.accreditation}
                          </span>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <Badge variant={campus.type === 'Negeri' ? 'info' : 'secondary'} className="text-xs">
                            {campus.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {campus.featured
                            ? <Badge variant="success" className="text-xs">Unggulan</Badge>
                            : <span className="text-xs text-muted-foreground">—</span>
                          }
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {canUpdate && (
                              <Button
                                variant="ghost" size="icon"
                                className="h-9 w-9 hover:bg-primary-soft hover:text-primary"
                                onClick={() => openEdit(campus)}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                            )}
                            {canDelete && (
                              <Button
                                variant="ghost" size="icon"
                                className="h-9 w-9 hover:bg-red-500/10 hover:text-red-500"
                                onClick={() => setDeleteTarget(campus)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>

        {!loading && filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border">
            <PaginationBar page={page} setPage={setPage} totalPages={totalPages}
              totalItems={totalItems} start={start} end={end} />
          </div>
        )}
      </Card>

      {/* Single delete confirmation dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Pindahkan ke Recycle Bin?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{deleteTarget?.name}</strong> akan dipindahkan ke Recycle Bin dan dapat dipulihkan dalam 30 hari.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleDelete(deleteTarget)}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              Pindahkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Slide-in / bottom-sheet form panel */}
      <CampusFormPanel
        open={panelOpen}
        onClose={closePanel}
        initialData={editTarget}
        onSaved={() => { load(); closePanel() }}
      />

      {/* Delete all dialog */}
      <DeleteAllDialog
        open={deleteAllOpen}
        onClose={setDeleteAllOpen}
        onConfirm={handleDeleteAll}
        count={campuses.length}
        loading={deletingAll}
      />
    </div>
  )
}
