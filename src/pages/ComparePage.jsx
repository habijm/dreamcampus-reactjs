import { useState, useEffect, Fragment } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import {
  GitCompare, Plus, X, Search, CheckCircle2, XCircle,
  ArrowRight, BarChart3, Globe, ChevronDown, ChevronUp, Award,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/misc'
import { useCampusesQuery, useMajorsQuery } from '@/hooks/useCampusQueries'
import { isSafeUrl, sanitizeUrl } from '@/lib/security'
import { NotificationBar, AdBanner, AdInline } from '@/components/ads/AdsComponents'
import { formatCurrency, getAccreditationColor, cn } from '@/lib/utils'

const MAX_CAMPUSES = 4
const ACCREDITATION_RANK = { 'Unggul': 5, 'A': 5, 'Baik Sekali': 4, 'B': 3, 'Baik': 2, 'C': 1 }

const CRITERIA_GROUPS = [
  {
    label: 'Informasi Umum',
    rows: [
      { key: 'type',             label: 'Jenis Kampus',     type: 'text' },
      { key: 'location',         label: 'Kota',             type: 'text' },
      { key: 'province',         label: 'Provinsi',         type: 'text' },
      { key: 'established_year', label: 'Tahun Berdiri',    type: 'text' },
      { key: 'student_count',    label: 'Jumlah Mahasiswa', type: 'number_fmt' },
    ],
  },
  {
    label: 'Akademik',
    rows: [
      { key: 'accreditation',  label: 'Akreditasi Kampus', type: 'accreditation' },
      { key: 'major_count',    label: 'Jumlah Jurusan IT', type: 'number' },
      { key: 'it_focus_count', label: 'Bidang IT',         type: 'number' },
      { key: 'it_focus',       label: 'Fokus IT',          type: 'tags' },
    ],
  },
  {
    label: 'Keuangan',
    rows: [
      { key: 'min_tuition', label: 'UKT / Biaya Min', type: 'currency' },
      { key: 'max_tuition', label: 'Biaya Maks',      type: 'currency' },
      { key: 'beasiswa',    label: 'Beasiswa',        type: 'boolean' },
    ],
  },
  {
    label: 'Lainnya',
    rows: [
      { key: 'website', label: 'Website', type: 'link' },
    ],
  },
]

function CampusLogo({ campus, size = 'md' }) {
  const [imgError, setImgError] = useState(false)
  const s = { sm: 'w-10 h-10 text-small', md: 'w-14 h-14 text-small', lg: 'w-16 h-16 text-base' }
  const px = size === 'sm' ? 40 : size === 'lg' ? 64 : 56
  if (isSafeUrl(campus.logo_url) && !imgError) {
    return (
      <img
        src={sanitizeUrl(campus.logo_url)}
        alt={campus.name}
        width={px}
        height={px}
        loading="lazy"
        decoding="async"
        onError={() => setImgError(true)}
        className={cn('rounded-2xl object-contain bg-white border border-border flex-shrink-0', s[size])}
      />
    )
  }
  return (
    <div className={cn('rounded-2xl bg-primary-soft text-primary border border-border font-bold font-display flex items-center justify-center flex-shrink-0', s[size])}>
      {campus.short_name?.slice(0, 3) || campus.name.slice(0, 2).toUpperCase()}
    </div>
  )
}

function getRowValue(row, campus, majors) {
  const campusMajors = majors.filter(m => m.campus_id === campus.id)
  if (row.key === 'major_count')    return campusMajors.length
  if (row.key === 'it_focus_count') return (campus.it_focus || []).length
  if (row.key === 'beasiswa')       return campus.type === 'Negeri'
  return campus[row.key]
}

function CellValue({ row, campus, majors }) {
  const value = getRowValue(row, campus, majors)
  if (value === null || value === undefined || value === '') {
    return <span className="text-muted-foreground text-small">—</span>
  }

  switch (row.type) {
    case 'accreditation':
      return (
        <span className={cn('px-2.5 py-0.5 rounded-full text-caption font-semibold border', getAccreditationColor(value))}>
          {value}
        </span>
      )
    case 'currency':
      return (
        <span className="text-small font-semibold text-foreground">
          {value === 0 ? 'Gratis' : formatCurrency(value)}
        </span>
      )
    case 'number_fmt':
      return <span className="text-small font-medium">{Number(value).toLocaleString('id-ID')}</span>
    case 'number':
      return <span className="text-lg font-display font-extrabold text-primary">{value}</span>
    case 'tags':
      return (
        <div className="flex flex-wrap gap-1">
          {(value || []).map(t => (
            <Badge key={t} variant="info" className="text-caption px-2 py-0.5">{t}</Badge>
          ))}
        </div>
      )
    case 'boolean':
      return value
        ? <span className="inline-flex items-center gap-1 text-primary text-small font-semibold"><CheckCircle2 className="w-4 h-4" />Ya</span>
        : <span className="inline-flex items-center gap-1 text-muted-foreground text-small"><XCircle className="w-4 h-4" />Tidak</span>
    case 'link':
      return isSafeUrl(value)
        ? (
          <a href={sanitizeUrl(value)} target="_blank" rel="noopener noreferrer" className="text-primary text-small hover:underline inline-flex items-center gap-1 truncate max-w-[160px]">
            <Globe className="w-3.5 h-3.5 flex-shrink-0" />
            {value.replace(/https?:\/\//, '')}
          </a>
        )
        : <span className="text-muted-foreground text-small">—</span>
    default:
      return <span className="text-small text-foreground">{value}</span>
  }
}

function isBest(row, campus, allCampuses, majors) {
  if (!['accreditation', 'major_count', 'it_focus_count', 'min_tuition'].includes(row.key)) return false
  const getVal = (c) => {
    const campusMajors = majors.filter(m => m.campus_id === c.id)
    if (row.key === 'major_count') return campusMajors.length
    if (row.key === 'it_focus_count') return (c.it_focus || []).length
    if (row.key === 'accreditation') return ACCREDITATION_RANK[c.accreditation] || 0
    if (row.key === 'min_tuition') return c.min_tuition
    return 0
  }
  const myVal = getVal(campus)
  const allVals = allCampuses.map(getVal)
  if (row.key === 'min_tuition') return myVal === Math.min(...allVals)
  return myVal === Math.max(...allVals) && myVal > 0
}

function CampusPicker({ allCampuses, selected, onSelect, onClose }) {
  const [search, setSearch] = useState('')
  const filtered = allCampuses.filter(c =>
    !selected.some(s => s.id === c.id) &&
    (c.name.toLowerCase().includes(search.toLowerCase()) ||
     c.short_name?.toLowerCase().includes(search.toLowerCase()) ||
     c.location.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          autoFocus
          placeholder="Cari nama kampus..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>
      <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
        {filtered.length === 0 && (
          <p className="text-center text-muted-foreground text-small py-6">Tidak ada kampus ditemukan</p>
        )}
        {filtered.map(campus => (
          <button
            key={campus.id}
            type="button"
            onClick={() => { onSelect(campus); onClose() }}
            className="w-full flex items-center gap-3 min-h-[48px] p-3 rounded-2xl border border-transparent hover:border-border hover:bg-primary-softer transition-all text-left group"
          >
            <CampusLogo campus={campus} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-small text-foreground truncate">{campus.name}</p>
              <p className="text-caption text-muted-foreground">{campus.location} · {campus.accreditation}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 flex-shrink-0 transition-opacity" />
          </button>
        ))}
      </div>
    </div>
  )
}

const SLOT_COLORS = ['bg-blue-700', 'bg-blue-600', 'bg-sky-600', 'bg-blue-500']

export default function ComparePage() {
  const [searchParams] = useSearchParams()
  const [selected, setSelected]               = useState([])
  const [pickerOpen, setPickerOpen]           = useState(false)
  const [collapsedGroups, setCollapsedGroups] = useState({})

  const campusesQuery = useCampusesQuery()
  const majorsQuery   = useMajorsQuery()
  const allCampuses   = campusesQuery.data?.data || []
  const allMajors     = majorsQuery.data?.data || []
  const loading       = campusesQuery.isLoading || majorsQuery.isLoading

  useEffect(() => {
    const param = searchParams.get('campuses')
    if (!param || allCampuses.length === 0 || selected.length > 0) return
    const ids = param.split(',').map(s => s.trim()).filter(Boolean).slice(0, MAX_CAMPUSES)
    const matched = allCampuses.filter(c => ids.includes(String(c.id)))
    if (matched.length > 0) setSelected(matched)
  }, [searchParams, allCampuses, selected.length])

  function addCampus(campus) {
    if (selected.length < MAX_CAMPUSES) setSelected(p => [...p, campus])
  }

  function removeCampus(id) {
    setSelected(p => p.filter(c => c.id !== id))
  }

  function toggleGroup(label) {
    setCollapsedGroups(p => ({ ...p, [label]: !p[label] }))
  }

  return (
    <div className="min-h-screen bg-background">
      <NotificationBar page="bandingkan" />
      <AdBanner page="bandingkan" />

      <section className="hero-gradient py-10 md:py-14 border-b border-border">
        <div className="page-container text-center space-y-3">
          <Badge variant="pill" icon={GitCompare}>Bandingkan Kampus</Badge>
          <h1 className="text-h2 font-display text-foreground">
            Perbandingan <span className="title-accent">Kampus IT</span>
          </h1>
          <p className="text-body-lg text-muted-foreground max-w-xl mx-auto">
            Pilih 2–4 kampus untuk dibandingkan secara berdampingan.
          </p>
        </div>
      </section>

      <div className="page-container py-8 space-y-8">
        {/* Campus selector bar */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-h3 font-display">Pilih Kampus</h2>
            <Badge variant="pill">{selected.length}/{MAX_CAMPUSES}</Badge>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {selected.map((campus, i) => (
              <div key={campus.id} className="card-soft p-4 relative text-center space-y-2">
                <button
                  type="button"
                  onClick={() => removeCampus(campus.id)}
                  aria-label={`Hapus ${campus.name}`}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-primary-soft text-primary flex items-center justify-center hover:bg-blue-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex justify-center pt-1">
                  <CampusLogo campus={campus} size="md" />
                </div>
                <div>
                  <p className="font-display font-bold text-small text-foreground leading-tight truncate">
                    {campus.short_name || campus.name}
                  </p>
                  <p className="text-caption text-muted-foreground mt-0.5 truncate">{campus.location}</p>
                </div>
                <span className={cn('inline-block text-caption px-2.5 py-0.5 rounded-full font-semibold text-white', SLOT_COLORS[i])}>
                  Kampus {String.fromCharCode(65 + i)}
                </span>
              </div>
            ))}

            {Array.from({ length: MAX_CAMPUSES - selected.length }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPickerOpen(true)}
                disabled={loading}
                className="rounded-3xl border-2 border-dashed border-border bg-white p-4 flex flex-col items-center justify-center gap-2 hover:border-primary hover:bg-primary-softer transition-all min-h-[140px] group"
              >
                <div className="w-10 h-10 rounded-2xl bg-primary-soft text-primary flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <span className="text-small text-muted-foreground group-hover:text-primary font-semibold">
                  Tambah Kampus
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Picker */}
        {pickerOpen && (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle>Pilih Kampus untuk Dibandingkan</CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setPickerOpen(false)} aria-label="Tutup">
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <CampusPicker
                allCampuses={allCampuses}
                selected={selected}
                onSelect={addCampus}
                onClose={() => setPickerOpen(false)}
              />
            </CardContent>
          </Card>
        )}

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-44 rounded-3xl" />
            <Skeleton className="h-44 rounded-3xl" />
          </div>
        )}

        {/* Empty states */}
        {!loading && selected.length === 0 && (
          <Card variant="tinted">
            <CardContent className="py-16 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-white border border-border text-primary flex items-center justify-center mx-auto shadow-soft">
                <GitCompare className="w-8 h-8" />
              </div>
              <h2 className="text-h3 font-display">Belum Ada Kampus Dipilih</h2>
              <p className="text-body text-muted-foreground max-w-sm mx-auto">
                Pilih minimal 2 kampus di atas untuk mulai membandingkan secara detail.
              </p>
              <Button onClick={() => setPickerOpen(true)}>
                <Plus className="w-4 h-4" /> Mulai Pilih Kampus
              </Button>
            </CardContent>
          </Card>
        )}

        {!loading && selected.length === 1 && (
          <Card variant="tinted">
            <CardContent className="py-10 text-center space-y-3">
              <p className="text-body text-muted-foreground">
                Tambahkan minimal 1 kampus lagi untuk memulai perbandingan.
              </p>
              <Button variant="outline" onClick={() => setPickerOpen(true)}>
                <Plus className="w-4 h-4" /> Pilih Kampus Kedua
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Comparison Content */}
        {selected.length >= 2 && (
          <div className="space-y-6">
            <AdInline page="bandingkan" />

            {/* Score bar summary */}
            <Card>
              <CardContent className="p-5 md:p-6 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  <h3 className="font-display font-semibold text-base">Skor Kekuatan Kampus</h3>
                  <span className="text-small text-muted-foreground">(akreditasi, jurusan IT, bidang IT)</span>
                </div>
                <div className="space-y-3">
                  {selected.map((campus, i) => {
                    const campusMajors = allMajors.filter(m => m.campus_id === campus.id)
                    const accScore = (ACCREDITATION_RANK[campus.accreditation] || 1) / 5
                    const majorScore = Math.min(campusMajors.length / 10, 1)
                    const itScore = Math.min((campus.it_focus || []).length / 7, 1)
                    const totalScore = Math.round((accScore * 0.4 + majorScore * 0.35 + itScore * 0.25) * 100)
                    return (
                      <div key={campus.id} className="flex items-center gap-3">
                        <span className={cn('text-caption font-bold text-white px-2.5 py-0.5 rounded-full flex-shrink-0', SLOT_COLORS[i])}>
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="text-small font-semibold w-28 sm:w-36 truncate flex-shrink-0">
                          {campus.short_name || campus.name}
                        </span>
                        <div className="flex-1 h-2.5 bg-primary-soft rounded-full overflow-hidden">
                          <div className={cn('h-full rounded-full transition-all duration-500', SLOT_COLORS[i])} style={{ width: `${totalScore}%` }} />
                        </div>
                        <span className="text-small font-bold text-primary w-10 text-right flex-shrink-0">{totalScore}%</span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Mobile: Stacked Cards per Campus */}
            <div className="md:hidden space-y-4">
              {selected.map((campus, idx) => (
                <Card key={campus.id}>
                  <CardHeader className="pb-3 border-b border-border">
                    <div className="flex items-center gap-3">
                      <CampusLogo campus={campus} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className={cn('text-caption font-bold text-white px-2 py-0.5 rounded-full', SLOT_COLORS[idx])}>
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <CardTitle className="truncate">{campus.short_name || campus.name}</CardTitle>
                        </div>
                        <p className="text-small text-muted-foreground">{campus.location}</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 space-y-3">
                    {CRITERIA_GROUPS.flatMap(g => g.rows).map(row => {
                      const best = isBest(row, campus, selected, allMajors)
                      return (
                        <div key={row.key} className="flex items-start justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
                          <span className="text-small text-muted-foreground">{row.label}</span>
                          <div className="text-right flex items-center gap-1.5 flex-wrap justify-end">
                            <CellValue row={row} campus={campus} majors={allMajors} />
                            {best && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-primary-soft text-primary text-caption font-semibold">
                                <Award className="w-3 h-3" /> Terbaik
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Desktop: Table with Sticky First Column */}
            <div className="hidden md:block card-soft overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px]">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="sticky left-0 z-10 bg-primary-softer p-4 text-left text-small font-semibold text-foreground w-44 border-r border-border">
                        Kriteria
                      </th>
                      {selected.map((campus, i) => (
                        <th key={campus.id} className="p-4 bg-white text-center">
                          <div className="flex flex-col items-center gap-2">
                            <CampusLogo campus={campus} size="sm" />
                            <div>
                              <span className={cn('inline-block text-caption font-bold text-white px-2 py-0.5 rounded-full mb-1', SLOT_COLORS[i])}>
                                Kampus {String.fromCharCode(65 + i)}
                              </span>
                              <p className="font-display font-bold text-small text-foreground leading-tight">
                                {campus.short_name || campus.name}
                              </p>
                              <p className="text-caption text-muted-foreground">{campus.location}</p>
                            </div>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CRITERIA_GROUPS.map(group => (
                      <Fragment key={group.label}>
                        <tr className="cursor-pointer select-none" onClick={() => toggleGroup(group.label)}>
                          <td colSpan={selected.length + 1} className="bg-primary-softer border-y border-border px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              <span className="text-caption font-bold text-primary uppercase tracking-wider">{group.label}</span>
                              {collapsedGroups[group.label]
                                ? <ChevronDown className="w-4 h-4 text-primary" />
                                : <ChevronUp className="w-4 h-4 text-primary" />}
                            </div>
                          </td>
                        </tr>
                        {!collapsedGroups[group.label] && group.rows.map(row => (
                          <tr key={row.key} className="border-b border-border/60 hover:bg-primary-softer/50 transition-colors">
                            <td className="sticky left-0 z-10 bg-white p-4 text-small font-medium text-muted-foreground border-r border-border">
                              {row.label}
                            </td>
                            {selected.map(campus => {
                              const best = isBest(row, campus, selected, allMajors)
                              return (
                                <td key={campus.id} className="p-4 text-center align-middle">
                                  <div className="inline-flex flex-col items-center gap-1">
                                    <CellValue row={row} campus={campus} majors={allMajors} />
                                    {best && (
                                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-primary-soft text-primary text-caption font-semibold">
                                        <Award className="w-3 h-3" /> Terbaik
                                      </span>
                                    )}
                                  </div>
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
