import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, Pencil, Trash2, Search,
  BookOpen, Trash, X, MoreVertical, Upload,
} from 'lucide-react'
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
import { deleteMajor, deleteAllMajors } from '@/lib/services'
import { useCampusesQuery, useMajorsQuery } from '@/hooks/useCampusQueries'
import { usePagination, TablePerPageSelector, PaginationBar } from '@/hooks/usePagination'
import { useDebounce } from '@/hooks/useDebounce'
import { getAccreditationColor } from '@/lib/utils'
import { getSafeErrorMessage } from '@/lib/security'
import { useAuth } from '@/lib/AuthContext'
import { PERMISSIONS } from '@/lib/rbac'
import { MajorFormPanel } from '@/components/admin/major/MajorFormPanel'
import { DeleteAllDialog } from '@/components/admin/major/DeleteAllDialog'

function EmptyState({ onAdd, hasCampuses }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-3xl bg-primary-soft border border-border flex items-center justify-center">
          <BookOpen className="w-12 h-12 text-primary/60" />
        </div>
        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center shadow-sm">
          <span className="text-xs font-bold text-primary">0</span>
        </div>
      </div>
      <h3 className="font-display font-bold text-xl mb-2">Belum Ada Data Jurusan</h3>
      <p className="text-muted-foreground text-sm max-w-xs leading-relaxed mb-8">
        {hasCampuses
          ? 'Tambahkan jurusan IT ke kampus yang sudah ada.'
          : 'Tambahkan kampus terlebih dahulu sebelum menambah jurusan.'}
      </p>
      {hasCampuses ? (
        <div className="flex flex-col sm:flex-row gap-3">
          <Button onClick={onAdd} className="gap-2">
            <Plus className="w-4 h-4" /> Tambah Jurusan Pertama
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link to="/admin/import"><Upload className="w-4 h-4" /> Import dari File</Link>
          </Button>
        </div>
      ) : (
        <Button asChild className="gap-2">
          <Link to="/admin/kampus"><Plus className="w-4 h-4" /> Tambah Kampus Dulu</Link>
        </Button>
      )}
    </div>
  )
}

function FilterEmptyState({ onReset }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary-soft flex items-center justify-center mb-4">
        <Search className="w-8 h-8 text-primary" />
      </div>
      <h3 className="font-display font-semibold text-lg mb-2">Jurusan Tidak Ditemukan</h3>
      <p className="text-muted-foreground text-sm mb-5 max-w-xs">
        Tidak ada jurusan yang cocok dengan filter yang digunakan.
      </p>
      <Button variant="outline" size="sm" onClick={onReset} className="gap-2">
        <X className="w-3.5 h-3.5" /> Reset Filter
      </Button>
    </div>
  )
}

export default function AdminMajorPage() {
  const { hasPermission } = useAuth()
  const canCreate = hasPermission(PERMISSIONS.MAJOR_CREATE)
  const canUpdate = hasPermission(PERMISSIONS.MAJOR_UPDATE)
  const canDelete = hasPermission(PERMISSIONS.MAJOR_DELETE)
  const canDeleteAll = hasPermission(PERMISSIONS.MAJOR_DELETE_ALL)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [filterCampus, setFilterCampus] = useState('all')
  const [filterDegree, setFilterDegree] = useState('all')

  const [panelOpen, setPanelOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [openMenuId, setOpenMenuId] = useState(null)

  const [deleteAllOpen, setDeleteAllOpen] = useState(false)
  const [deletingAll, setDeletingAll] = useState(false)

  const hasFilter = search || filterCampus !== 'all' || filterDegree !== 'all'

  const [serverData, setServerData] = useState([])
  const [serverTotal, setServerTotal] = useState(0)

  const { page, setPage, perPage, changePerPage, totalItems, totalPages, pageData, start, end } =
    usePagination({ data: serverData, defaultPerPage: 10, storageKey: 'admin-major', serverTotal })

  const campusesQuery = useCampusesQuery()
  const campuses = campusesQuery.data?.data || []

  const majorsQuery = useMajorsQuery(filterCampus, {
    page,
    perPage,
    search: debouncedSearch,
    degree: filterDegree,
  })

  useEffect(() => {
    if (majorsQuery.data) {
      const campusMap = Object.fromEntries(campuses.map(camp => [camp.id, camp]))
      const enriched = (majorsQuery.data.data || []).map(maj => ({
        ...maj,
        campus: campusMap[maj.campus_id] || maj.campuses || null,
      }))
      setServerData(enriched)
      setServerTotal(majorsQuery.data.count || 0)
    }
  }, [majorsQuery.data, campuses])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, filterCampus, filterDegree, setPage])

  const majors = serverData
  const filtered = serverData
  const loading = majorsQuery.isLoading || campusesQuery.isLoading
  const load = majorsQuery.refetch

  function openAdd() {
    setEditTarget(null)
    setPanelOpen(true)
  }

  function openEdit(major) {
    setOpenMenuId(null)
    setEditTarget({ ...major })
    setPanelOpen(true)
  }

  function closePanel() {
    setPanelOpen(false)
    setTimeout(() => setEditTarget(null), 300)
  }

  function resetFilter() {
    setSearch('')
    setFilterCampus('all')
    setFilterDegree('all')
  }

  async function handleDelete(major) {
    if (!major) return
    try {
      const { error } = await deleteMajor(major.id)
      if (error) throw error
      await load()
      toast({
        title: 'Dipindahkan ke Recycle Bin',
        description: `${major.name} bisa dipulihkan dari Recycle Bin`,
        variant: 'success',
      })
    } catch (err) {
      toast({
        title: 'Gagal menghapus',
        description: getSafeErrorMessage(err, 'Terjadi kesalahan saat menghapus jurusan.'),
        variant: 'destructive',
      })
    } finally {
      setDeleteTarget(null)
    }
  }

  async function handleDeleteAll() {
    setDeletingAll(true)
    try {
      const { error } = await deleteAllMajors()
      if (error) throw error
      await load()
      setDeleteAllOpen(false)
      toast({
        title: 'Semua Jurusan Dipindahkan ke Recycle Bin',
        description: `${majors.length} jurusan bisa dipulihkan dari Recycle Bin`,
        variant: 'success',
      })
    } catch (err) {
      toast({
        title: 'Gagal',
        description: getSafeErrorMessage(err, 'Terjadi kesalahan saat menghapus semua jurusan.'),
        variant: 'destructive',
      })
    } finally {
      setDeletingAll(false)
    }
  }

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl">Manajemen Jurusan IT</h1>
          <p className="text-muted-foreground text-sm mt-1">Kelola data jurusan IT di setiap kampus</p>
        </div>
        <div className="flex items-center gap-2">
          {canDeleteAll && majors.length > 0 && (
            <Button variant="outline" size="sm"
              className="gap-2 text-red-500 border-red-500/30 hover:bg-red-500/10"
              onClick={() => setDeleteAllOpen(true)}>
              <Trash className="w-3.5 h-3.5" /> Hapus Semua
            </Button>
          )}
          {canCreate && (
            <Button onClick={openAdd} className="gap-2">
              <Plus className="w-4 h-4" /> Tambah Jurusan
            </Button>
          )}
        </div>
      </div>

      {/* Card */}
      <Card className="border-border">
        {(majors.length > 0 || hasFilter) && (
          <div className="p-4 border-b border-border">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Cari jurusan..." value={search}
                  onChange={e => setSearch(e.target.value)} className="pl-9 h-10" />
              </div>
              <Select value={filterCampus} onValueChange={setFilterCampus}>
                <SelectTrigger className="w-40 h-10"><SelectValue placeholder="Kampus" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Kampus</SelectItem>
                  {campuses.map(c =>
                    <SelectItem key={c.id} value={c.id}>{c.short_name || c.name}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <Select value={filterDegree} onValueChange={setFilterDegree}>
                <SelectTrigger className="w-28 h-10"><SelectValue placeholder="Jenjang" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua</SelectItem>
                  {['D3', 'S1', 'S2', 'S3'].map(d =>
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2 ml-auto">
                <TablePerPageSelector value={perPage} onChange={changePerPage} />
                <Badge variant="secondary" className="whitespace-nowrap">{totalItems} jurusan</Badge>
              </div>
            </div>
          </div>
        )}

        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) =>
                <Skeleton key={i} className="h-14 w-full rounded-2xl" />
              )}
            </div>
          ) : majors.length === 0 ? (
            <EmptyState onAdd={openAdd} hasCampuses={campuses.length > 0} />
          ) : filtered.length === 0 ? (
            <FilterEmptyState onReset={resetFilter} />
          ) : (
            <>
              {/* Mobile card list (< 768px) */}
              <div className="md:hidden divide-y divide-border">
                {pageData.map(major => (
                  <div key={major.id} className="p-4 flex items-start gap-3 relative">
                    <div className="w-10 h-10 bg-primary-soft text-primary rounded-2xl flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{major.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {major.campus?.short_name || major.campus?.name || '—'}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <Badge variant="secondary" className="text-[11px]">{major.degree}</Badge>
                        <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold border ${getAccreditationColor(major.accreditation)}`}>
                          {major.accreditation}
                        </span>
                      </div>
                    </div>
                    {(canUpdate || canDelete) && (
                      <div className="relative flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Aksi ${major.name}`}
                          onClick={() => setOpenMenuId(openMenuId === major.id ? null : major.id)}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                        {openMenuId === major.id && (
                          <div className="absolute right-0 top-11 z-20 w-36 bg-card border border-border rounded-2xl shadow-float p-1.5 space-y-1">
                            {canUpdate && (
                              <button
                                type="button"
                                onClick={() => openEdit(major)}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl hover:bg-primary-soft hover:text-primary text-left"
                              >
                                <Pencil className="w-3.5 h-3.5" /> Edit
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => { setOpenMenuId(null); setDeleteTarget(major) }}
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
                      <TableHead>Nama Jurusan</TableHead>
                      <TableHead>Kampus</TableHead>
                      <TableHead>Jenjang</TableHead>
                      <TableHead>Akreditasi</TableHead>
                      <TableHead className="hidden lg:table-cell">Bidang IT</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageData.map(major => (
                      <TableRow key={major.id} className="even:bg-primary-softer/30 hover:bg-primary-soft/50 transition-colors">
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 bg-primary-soft text-primary rounded-xl flex items-center justify-center flex-shrink-0">
                              <BookOpen className="w-4 h-4" />
                            </div>
                            <span className="font-semibold text-sm text-foreground">{major.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {major.campus?.short_name || major.campus?.name || '—'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">{major.degree}</Badge>
                        </TableCell>
                        <TableCell>
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${getAccreditationColor(major.accreditation)}`}>
                            {major.accreditation}
                          </span>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {(major.it_fields || []).slice(0, 2).map(f => (
                              <span key={f} className="text-xs bg-primary-soft text-primary px-2 py-0.5 rounded-full border border-border">
                                {f}
                              </span>
                            ))}
                            {(major.it_fields || []).length > 2 && (
                              <span className="text-xs text-muted-foreground">
                                +{major.it_fields.length - 2}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {canUpdate && (
                              <Button
                                variant="ghost" size="icon"
                                className="h-9 w-9 hover:bg-primary-soft hover:text-primary"
                                onClick={() => openEdit(major)}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                            )}
                            {canDelete && (
                              <Button
                                variant="ghost" size="icon"
                                className="h-9 w-9 hover:bg-red-500/10 hover:text-red-500"
                                onClick={() => setDeleteTarget(major)}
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

      {/* Slide-in / bottom-sheet panel */}
      <MajorFormPanel
        open={panelOpen}
        onClose={closePanel}
        initialData={editTarget}
        campuses={campuses}
        onSaved={() => { load(); closePanel() }}
      />

      {/* Delete all dialog */}
      <DeleteAllDialog
        open={deleteAllOpen}
        onClose={setDeleteAllOpen}
        onConfirm={handleDeleteAll}
        count={majors.length}
        loading={deletingAll}
      />
    </div>
  )
}
