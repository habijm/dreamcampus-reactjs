import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, Building2, GitCompare, LayoutGrid, Layers,
  RefreshCw, SlidersHorizontal, X,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/misc'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { CampusCard } from '@/components/campus/CampusCard'
import { NotificationBar, AdBanner, AdCard, AdInline } from '@/components/ads/AdsComponents'
import { useCampusesQuery } from '@/hooks/useCampusQueries'
import { PROVINCES, ACCREDITATION_OPTIONS } from '@/lib/mockData'
import {
  usePagination, useInfiniteScroll,
  GridPerPageSelector, PaginationBar, InfiniteScrollSentinel,
} from '@/hooks/usePagination'
import { useDebounce } from '@/hooks/useDebounce'
import { cn } from '@/lib/utils'

function SkeletonCard() {
  return (
    <div className="card-soft p-5 space-y-3">
      <div className="flex gap-3">
        <Skeleton className="w-14 h-14 rounded-2xl flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-2/3" />
      <Skeleton className="h-11 w-full rounded-full" />
    </div>
  )
}

function DatabaseEmptyState() {
  return (
    <div className="card-soft max-w-md mx-auto p-8 text-center space-y-4">
      <div className="w-16 h-16 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto">
        <Building2 className="w-8 h-8" />
      </div>
      <h2 className="text-h3 font-display">Belum Ada Kampus</h2>
      <p className="text-body text-muted-foreground">
        Database kampus masih kosong. Coba muat ulang beberapa saat lagi.
      </p>
      <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
        <Button variant="outline" onClick={() => window.location.reload()}>
          <RefreshCw className="w-4 h-4" /> Muat Ulang
        </Button>
        <Button asChild>
          <Link to="/rekomendasi">Coba Rekomendasi</Link>
        </Button>
      </div>
    </div>
  )
}

function FilterEmptyState({ onReset }) {
  return (
    <div className="card-soft max-w-md mx-auto p-8 text-center space-y-4">
      <div className="w-16 h-16 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto">
        <Search className="w-8 h-8" />
      </div>
      <h3 className="text-h3 font-display">Kampus Tidak Ditemukan</h3>
      <p className="text-body text-muted-foreground">
        Tidak ada kampus yang cocok dengan filter atau pencarianmu.
      </p>
      <Button variant="outline" onClick={onReset}>
        <RefreshCw className="w-4 h-4" /> Reset filter
      </Button>
    </div>
  )
}

function PaginationView({ filterParams }) {
  const [serverPageData, setServerPageData] = useState([])
  const [serverTotal, setServerTotal]       = useState(0)

  const {
    page, setPage, perPage, changePerPage,
    totalItems, totalPages, pageData, start, end,
  } = usePagination({ data: serverPageData, defaultPerPage: 9, storageKey: 'campus-list', serverTotal })

  const { data: queryRes, isLoading } = useCampusesQuery({
    ...filterParams,
    page,
    perPage,
  })

  useEffect(() => {
    if (queryRes) {
      setServerPageData(queryRes.data || [])
      setServerTotal(queryRes.count || 0)
    }
  }, [queryRes])

  useEffect(() => {
    setPage(1)
  }, [filterParams.search, filterParams.province, filterParams.accreditation, filterParams.type, filterParams.itField, setPage])

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <p className="text-small text-muted-foreground">
          Halaman <span className="font-semibold text-foreground">{page}</span> dari{' '}
          <span className="font-semibold text-foreground">{totalPages}</span> ({totalItems} kampus)
        </p>
        <GridPerPageSelector value={perPage} onChange={changePerPage} />
      </div>

      <AdCard page="kampus" />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: perPage }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pageData.map(campus => <CampusCard key={campus.id} campus={campus} />)}
        </div>
      )}

      <PaginationBar
        page={page} setPage={setPage}
        totalPages={totalPages} totalItems={totalItems}
        start={start} end={end}
      />
    </div>
  )
}

function InfiniteView({ filtered }) {
  const { pageData, hasMore, loading, loadMore, sentinelRef, visible, total } =
    useInfiniteScroll({ data: filtered, defaultPerPage: 9 })

  return (
    <div className="space-y-5">
      <p className="text-small text-muted-foreground">
        Menampilkan <span className="font-semibold text-foreground">{Math.min(visible, total)}</span> dari{' '}
        <span className="font-semibold text-foreground">{total}</span> kampus
      </p>

      <AdCard page="kampus" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {pageData.slice(0, 6).map(campus => (
          <CampusCard key={campus.id} campus={campus} />
        ))}
      </div>
      {pageData.length > 6 && (
        <>
          <AdInline page="kampus" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {pageData.slice(6).map(campus => (
              <CampusCard key={campus.id} campus={campus} />
            ))}
          </div>
        </>
      )}

      <InfiniteScrollSentinel sentinelRef={sentinelRef} loading={loading} hasMore={hasMore} onLoadMore={loadMore} />
    </div>
  )
}

export default function CampusListPage() {
  const [search, setSearch]         = useState('')
  const debouncedSearch             = useDebounce(search, 300)
  const [province, setProvince]     = useState('Semua Provinsi')
  const [accreditation, setAccred]  = useState('any')
  const [type, setType]             = useState('all')
  const [itField, setItField]       = useState('all')
  const [sortBy, setSortBy]         = useState('name')
  const [filterOpen, setFilterOpen] = useState(false)
  const [viewMode, setViewMode]     = useState(() =>
    localStorage.getItem('dc_campus_view') || 'pagination'
  )

  const filterParams = useMemo(() => ({
    search: debouncedSearch,
    province,
    accreditation,
    type,
    itField,
  }), [debouncedSearch, province, accreditation, type, itField])

  const { data: allRes, isLoading: loading } = useCampusesQuery()
  const campuses = allRes?.data || []

  const allItFields = useMemo(
    () => [...new Set(campuses.flatMap(c => c.it_focus || []))].sort(),
    [campuses]
  )

  const filtered = useMemo(() => {
    let result = [...campuses]
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase()
      result = result.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.short_name?.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      )
    }
    if (province !== 'Semua Provinsi') result = result.filter(c => c.province === province)
    if (accreditation !== 'any')       result = result.filter(c => c.accreditation === accreditation)
    if (type !== 'all')                result = result.filter(c => c.type === type)
    if (itField !== 'all')             result = result.filter(c => (c.it_focus || []).includes(itField))
    if (sortBy === 'tuition_asc')      result.sort((a, b) => (a.min_tuition || 0) - (b.min_tuition || 0))
    else if (sortBy === 'tuition_desc') result.sort((a, b) => (b.min_tuition || 0) - (a.min_tuition || 0))
    else                               result.sort((a, b) => a.name.localeCompare(b.name))
    return result
  }, [debouncedSearch, province, accreditation, type, itField, sortBy, campuses])

  const handleViewMode = useCallback((v) => {
    setViewMode(v)
    localStorage.setItem('dc_campus_view', v)
  }, [])

  const activeChips = useMemo(() => {
    const chips = []
    if (search) chips.push({ key: 'search', label: `Cari: "${search}"`, clear: () => setSearch('') })
    if (province !== 'Semua Provinsi') chips.push({ key: 'province', label: province, clear: () => setProvince('Semua Provinsi') })
    if (accreditation !== 'any') chips.push({ key: 'accreditation', label: `Akreditasi: ${accreditation}`, clear: () => setAccred('any') })
    if (type !== 'all') chips.push({ key: 'type', label: type, clear: () => setType('all') })
    if (itField !== 'all') chips.push({ key: 'itField', label: itField, clear: () => setItField('all') })
    return chips
  }, [search, province, accreditation, type, itField])

  const resetAll = useCallback(() => {
    setSearch('')
    setProvince('Semua Provinsi')
    setAccred('any')
    setType('all')
    setItField('all')
    setSortBy('name')
  }, [])

  const isDatabaseEmpty = !loading && campuses.length === 0
  const isFilterEmpty   = !loading && campuses.length > 0 && filtered.length === 0

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <section className="hero-gradient py-10 md:py-14 border-b border-border">
        <div className="page-container text-center space-y-3">
          <Badge variant="pill" icon={Building2}>Direktori Kampus IT</Badge>
          <h1 className="text-h2 font-display text-foreground">
            Semua <span className="title-accent">Kampus IT</span>
          </h1>
          <p className="text-body-lg text-muted-foreground max-w-xl mx-auto">
            {isDatabaseEmpty
              ? 'Database kampus sedang dipersiapkan'
              : `Jelajahi ${campuses.length}+ kampus dengan program teknologi informasi di Indonesia.`}
          </p>
        </div>
      </section>

      <div className="page-container py-8 space-y-6">
        <NotificationBar page="kampus" />
        <AdBanner page="kampus" />
        {/* Search & Filter */}
        {!isDatabaseEmpty && (
          <div className="card-soft p-4 md:p-5 space-y-4">
            {/* Mobile & Desktop Search Row */}
            <div className="flex gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Cari nama kampus atau kota..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFilterOpen(true)}
                className="lg:hidden flex-shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filter
                {activeChips.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full bg-primary text-white text-caption">
                    {activeChips.length}
                  </span>
                )}
              </Button>
            </div>

            {/* Desktop Filter Row */}
            <div className="hidden lg:grid lg:grid-cols-5 gap-3">
              <Select value={province} onValueChange={setProvince}>
                <SelectTrigger aria-label="Filter provinsi"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PROVINCES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={accreditation} onValueChange={setAccred}>
                <SelectTrigger aria-label="Filter akreditasi"><SelectValue placeholder="Akreditasi" /></SelectTrigger>
                <SelectContent>
                  {ACCREDITATION_OPTIONS.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger aria-label="Filter jenis kampus"><SelectValue placeholder="Jenis" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Jenis</SelectItem>
                  <SelectItem value="Negeri">Negeri (PTN)</SelectItem>
                  <SelectItem value="Swasta">Swasta (PTS)</SelectItem>
                </SelectContent>
              </Select>
              <Select value={itField} onValueChange={setItField}>
                <SelectTrigger aria-label="Filter bidang IT"><SelectValue placeholder="Bidang IT" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Bidang IT</SelectItem>
                  {allItFields.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger aria-label="Urutkan kampus"><SelectValue placeholder="Urutkan" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Urut: Nama (A-Z)</SelectItem>
                  <SelectItem value="tuition_asc">Biaya Termurah</SelectItem>
                  <SelectItem value="tuition_desc">Biaya Tertinggi</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Removable active filter chips */}
            {activeChips.length > 0 && (
              <div className="flex items-center gap-2 pt-2 border-t border-border flex-wrap">
                <span className="text-small text-muted-foreground">Filter aktif:</span>
                {activeChips.map(chip => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.clear}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full bg-primary-soft text-primary text-small font-medium hover:bg-blue-100 transition-colors"
                  >
                    <span>{chip.label}</span>
                    <X className="w-3.5 h-3.5" />
                  </button>
                ))}
                <Button variant="ghost" size="sm" onClick={resetAll} className="ml-auto text-muted-foreground">
                  Reset filter
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Mobile Filter Bottom Sheet */}
        <Dialog open={filterOpen} onOpenChange={setFilterOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Filter Kampus</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Provinsi / Lokasi</Label>
                <Select value={province} onValueChange={setProvince}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PROVINCES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Akreditasi</Label>
                <Select value={accreditation} onValueChange={setAccred}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ACCREDITATION_OPTIONS.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Jenis Kampus</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Jenis</SelectItem>
                    <SelectItem value="Negeri">Negeri (PTN)</SelectItem>
                    <SelectItem value="Swasta">Swasta (PTS)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Bidang IT</Label>
                <Select value={itField} onValueChange={setItField}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Bidang IT</SelectItem>
                    {allItFields.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Urutkan</Label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name">Nama (A-Z)</SelectItem>
                    <SelectItem value="tuition_asc">Biaya Termurah</SelectItem>
                    <SelectItem value="tuition_desc">Biaya Tertinggi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => { resetAll(); setFilterOpen(false) }}>
                Reset
              </Button>
              <Button onClick={() => setFilterOpen(false)}>
                Terapkan ({filtered.length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Toolbar */}
        {!isDatabaseEmpty && !loading && (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-small text-muted-foreground">
              Menampilkan <span className="font-semibold text-foreground">{filtered.length}</span> kampus
            </p>
            <div className="flex items-center gap-2">
              <div className="flex rounded-full border border-border overflow-hidden bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => handleViewMode('pagination')}
                  className={cn(
                    'flex items-center gap-1.5 px-3 min-h-[36px] rounded-full text-small font-medium transition-colors',
                    viewMode === 'pagination' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Halaman</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleViewMode('infinite')}
                  className={cn(
                    'flex items-center gap-1.5 px-3 min-h-[36px] rounded-full text-small font-medium transition-colors',
                    viewMode === 'infinite' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Scroll</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <h2 className="sr-only">Daftar Kampus</h2>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : isDatabaseEmpty ? (
          <DatabaseEmptyState />
        ) : isFilterEmpty ? (
          <FilterEmptyState onReset={resetAll} />
        ) : viewMode === 'pagination' && sortBy === 'name' ? (
          <PaginationView filterParams={filterParams} />
        ) : (
          <InfiniteView filtered={filtered} />
        )}
      </div>
    </div>
  )
}
