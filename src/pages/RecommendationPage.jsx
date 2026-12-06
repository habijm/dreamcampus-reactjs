import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import {
  Sparkles, RotateCcw, Search, ChevronDown, ChevronUp,
  AlertCircle, Building2, RefreshCw, Share2, GitCompare,
  ArrowLeft, ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox, Progress, Skeleton } from '@/components/ui/misc'
import { CampusCard } from '@/components/campus/CampusCard'
import { NotificationBar, AdBanner, AdCard } from '@/components/ads/AdsComponents'
import { useCampusesQuery, useMajorsQuery } from '@/hooks/useCampusQueries'
import { logRecommendation } from '@/lib/services'
import { getRecommendations, getRecommendationLabel } from '@/lib/recommendation'
import { IT_FIELDS, PROVINCES, ACCREDITATION_OPTIONS, TUITION_RANGES } from '@/lib/mockData'
import { sanitizePreferences, checkRateLimit } from '@/lib/security'
import { usePagination, GridPerPageSelector, PaginationBar } from '@/hooks/usePagination'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'

const DEGREE_OPTIONS = [
  'Teknik Informatika', 'Ilmu Komputer', 'Sistem Informasi',
  'Sistem Komputer', 'Teknologi Informasi', 'Informatika',
  'Rekayasa Perangkat Lunak', 'Manajemen Informatika',
]

function ScoreDetailBar({ label, value }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-small">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold text-foreground">{value}%</span>
      </div>
      <Progress value={value} className="h-1.5" aria-label={label} />
    </div>
  )
}

function ScoreRing({ score }) {
  const deg = Math.round((Math.max(0, Math.min(100, score)) / 100) * 360)
  return (
    <div
      className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0"
      style={{ background: `conic-gradient(#2563EB 0deg ${deg}deg, #EAF1FF ${deg}deg 360deg)` }}
    >
      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center font-display font-extrabold text-small text-primary">
        {score}%
      </div>
    </div>
  )
}

function RecommendationResultCard({ campus, rank }) {
  const [expanded, setExpanded] = useState(false)
  const label = getRecommendationLabel(campus.score)

  async function handleShare() {
    const shareUrl = `${window.location.origin}/kampus/${campus.id}`
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${campus.name} — Rekomendasi DreamCampus`,
          text: `${campus.name} mendapat skor kecocokan ${campus.score}% di DreamCampus.`,
          url: shareUrl,
        })
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl)
        toast({ title: 'Tautan disalin', description: 'Link kampus disalin ke clipboard.', variant: 'success' })
      }
    } catch {
      // Abaikan jika user membatalkan share
    }
  }

  return (
    <Card className={cn(rank === 1 && 'border-primary')}>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className={cn(
              'w-8 h-8 rounded-full inline-flex items-center justify-center text-small font-bold',
              rank === 1 ? 'gradient-primary text-white' : 'bg-primary-soft text-primary'
            )}>
              #{rank}
            </span>
            <Badge variant="pill">{label.label}</Badge>
          </div>
          <ScoreRing score={campus.score} />
        </div>

        <CampusCard campus={campus} showScore={false} />

        <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
          <button
            type="button"
            onClick={() => setExpanded(prev => !prev)}
            className="inline-flex items-center gap-1 min-h-[44px] px-2 text-small font-semibold text-primary hover:text-primary-hover"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {expanded ? 'Sembunyikan' : 'Rincian'} Bobot
          </button>

          <div className="flex items-center gap-2">
            <Button type="button" variant="soft" size="sm" onClick={handleShare}>
              <Share2 className="w-3.5 h-3.5" /> Bagikan
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to={`/bandingkan?campuses=${campus.id}`}>
                <GitCompare className="w-3.5 h-3.5" /> Bandingkan
              </Link>
            </Button>
          </div>
        </div>

        {expanded && campus.scoreDetails && (
          <div className="space-y-2.5 p-4 bg-primary-softer rounded-2xl border border-border">
            <p className="text-small font-semibold text-foreground">Rincian Kecocokan</p>
            <ScoreDetailBar label="Bidang IT"    value={campus.scoreDetails.itField} />
            <ScoreDetailBar label="Jurusan"      value={campus.scoreDetails.major} />
            <ScoreDetailBar label="Lokasi"       value={campus.scoreDetails.location} />
            <ScoreDetailBar label="Akreditasi"   value={campus.scoreDetails.accreditation} />
            <ScoreDetailBar label="Biaya Kuliah" value={campus.scoreDetails.tuition} />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function RecommendationResults({ results }) {
  const {
    page, setPage, perPage, changePerPage,
    totalItems, totalPages, pageData, start, end,
  } = usePagination({ data: results, defaultPerPage: 6, storageKey: 'rekom-results' })

  if (results.length === 0) {
    return (
      <Card>
        <CardContent className="py-14 text-center space-y-3">
          <Search className="w-10 h-10 text-primary mx-auto" />
          <h3 className="text-h3 font-display">Tidak Ada Hasil</h3>
          <p className="text-body text-muted-foreground">Coba perluas preferensimu untuk mendapatkan rekomendasi.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-h3 font-display text-foreground">Hasil Rekomendasi ({totalItems})</h2>
          <p className="text-small text-muted-foreground">Diurutkan berdasarkan skor kecocokan tertinggi</p>
        </div>
        <GridPerPageSelector value={perPage} onChange={changePerPage} />
      </div>

      <AdCard page="rekomendasi" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {pageData.map((campus, idx) => (
          <RecommendationResultCard
            key={campus.id}
            campus={campus}
            rank={(page - 1) * perPage + idx + 1}
          />
        ))}
      </div>

      <PaginationBar
        page={page} setPage={setPage}
        totalPages={totalPages} totalItems={totalItems}
        start={start} end={end}
      />
    </div>
  )
}

export default function RecommendationPage() {
  const [searchParams] = useSearchParams()
  const [step, setStep] = useState(1)
  const [results, setResults] = useState([])
  const [hasSearched, setHasSearched] = useState(false)
  const [searching, setSearching] = useState(false)
  const [validationError, setValidationError] = useState('')
  const [rateLimited, setRateLimited] = useState(false)

  const [prefs, setPrefs] = useState({
    majorInterest: '',
    itInterests: searchParams.get('field') ? [searchParams.get('field')] : [],
    location: 'Semua Provinsi',
    accreditation: 'any',
    tuitionRange: 'any',
  })

  const campusesQuery = useCampusesQuery()
  const majorsQuery   = useMajorsQuery()
  const campuses = campusesQuery.data?.data || []
  const majors   = majorsQuery.data?.data || []
  const loading  = campusesQuery.isLoading || majorsQuery.isLoading

  useEffect(() => {
    if (searchParams.get('field') && campuses.length > 0 && !hasSearched) {
      handleSearch()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campuses.length])

  const isDatabaseEmpty = !loading && campuses.length === 0

  function isFormValid() {
    return (
      prefs.majorInterest !== '' ||
      prefs.itInterests.length > 0 ||
      prefs.location !== 'Semua Provinsi' ||
      prefs.accreditation !== 'any' ||
      prefs.tuitionRange !== 'any'
    )
  }

  function toggleItField(field) {
    setValidationError('')
    setPrefs(p => ({
      ...p,
      itInterests: p.itInterests.includes(field)
        ? p.itInterests.filter(f => f !== field)
        : [...p.itInterests, field],
    }))
  }

  function handleSearch() {
    if (!isFormValid()) {
      setValidationError('Pilih minimal satu preferensi terlebih dahulu.')
      return
    }
    if (!checkRateLimit('recommendation', 15, 60000)) {
      setRateLimited(true)
      setTimeout(() => setRateLimited(false), 10000)
      return
    }
    setValidationError('')
    setRateLimited(false)

    const safe = sanitizePreferences(prefs)
    setSearching(true)
    setTimeout(async () => {
      const recs = await getRecommendations(safe, campuses, majors)
      setResults(recs)
      setHasSearched(true)
      setSearching(false)
      logRecommendation(safe, recs)
    }, 350)
  }

  function handleReset() {
    setPrefs({ majorInterest: '', itInterests: [], location: 'Semua Provinsi', accreditation: 'any', tuitionRange: 'any' })
    setResults([])
    setHasSearched(false)
    setValidationError('')
    setRateLimited(false)
    setStep(1)
  }

  const STEP_TITLES = [
    'Minat Jurusan & Bidang IT',
    'Lokasi & Akreditasi',
    'Kisaran Biaya Kuliah',
  ]

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      <section className="hero-gradient py-10 md:py-14 border-b border-border">
        <div className="page-container text-center space-y-3">
          <Badge variant="pill" icon={Sparkles}>Content-Based Filtering</Badge>
          <h1 className="text-h2 font-display text-foreground">
            Rekomendasi <span className="title-accent">Kampus IT</span>
          </h1>
          <p className="text-body-lg text-muted-foreground max-w-xl mx-auto">
            {isDatabaseEmpty
              ? 'Database kampus sedang dipersiapkan oleh administrator.'
              : 'Isi preferensimu dalam 3 langkah singkat untuk melihat skor kecocokan kampus.'}
          </p>
        </div>
      </section>

      <div className="page-container py-8 space-y-6">
        <NotificationBar page="rekomendasi" />
        <AdBanner page="rekomendasi" />
        {isDatabaseEmpty ? (
          <Card className="max-w-md mx-auto">
            <CardContent className="p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto">
                <Building2 className="w-8 h-8" />
              </div>
              <h2 className="text-h3 font-display">Data Kampus Belum Tersedia</h2>
              <p className="text-body text-muted-foreground">Belum ada data kampus untuk dianalisis.</p>
              <Button variant="outline" onClick={() => window.location.reload()}>
                <RefreshCw className="w-4 h-4" /> Muat Ulang
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Form Column */}
            <div className="lg:col-span-5">
              <Card>
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="sr-only">Formulir Preferensi</h2>
                    <CardTitle>Preferensimu</CardTitle>
                    <span className="lg:hidden text-small font-semibold text-primary">
                      Langkah {step} / 3
                    </span>
                  </div>
                  <div className="lg:hidden space-y-1.5">
                    <Progress value={(step / 3) * 100} className="h-2" aria-label={`Langkah ${step} dari 3`} />
                    <p className="text-small text-muted-foreground">{STEP_TITLES[step - 1]}</p>
                  </div>
                  <CardDescription className="hidden lg:block">
                    Pilih minimal satu kriteria untuk menghitung kecocokan.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* Step 1: Jurusan & Bidang IT */}
                  <div className={cn('space-y-4', step !== 1 && 'hidden lg:block')}>
                    <div className="space-y-1.5">
                      <Label>Minat Jurusan</Label>
                      <Select
                        value={prefs.majorInterest || 'any'}
                        onValueChange={v => { setValidationError(''); setPrefs(p => ({ ...p, majorInterest: v === 'any' ? '' : v })) }}
                      >
                        <SelectTrigger aria-label="Minat Jurusan"><SelectValue placeholder="Semua Jurusan" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="any">Semua Jurusan</SelectItem>
                          {DEGREE_OPTIONS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Minat Bidang IT</Label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {IT_FIELDS.map(field => {
                          const checked = prefs.itInterests.includes(field)
                          return (
                            <label
                              key={field}
                              className={cn(
                                'flex items-center gap-2.5 min-h-[44px] px-3 py-2 rounded-xl border cursor-pointer text-small transition-colors',
                                checked ? 'border-primary bg-primary-soft text-primary font-semibold' : 'border-border bg-white text-foreground hover:bg-primary-softer'
                              )}
                            >
                              <Checkbox checked={checked} onCheckedChange={() => toggleItField(field)} />
                              <span className="truncate">{field}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Lokasi & Akreditasi */}
                  <div className={cn('space-y-4', step !== 2 && 'hidden lg:block')}>
                    <div className="space-y-1.5">
                      <Label>Lokasi Provinsi</Label>
                      <Select
                        value={prefs.location}
                        onValueChange={v => { setValidationError(''); setPrefs(p => ({ ...p, location: v })) }}
                      >
                        <SelectTrigger aria-label="Lokasi Provinsi"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {PROVINCES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Akreditasi Kampus</Label>
                      <Select
                        value={prefs.accreditation}
                        onValueChange={v => { setValidationError(''); setPrefs(p => ({ ...p, accreditation: v })) }}
                      >
                        <SelectTrigger aria-label="Akreditasi Kampus"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {ACCREDITATION_OPTIONS.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Step 3: Biaya Kuliah */}
                  <div className={cn('space-y-4', step !== 3 && 'hidden lg:block')}>
                    <div className="space-y-1.5">
                      <Label>Kisaran Biaya / Semester</Label>
                      <Select
                        value={prefs.tuitionRange}
                        onValueChange={v => { setValidationError(''); setPrefs(p => ({ ...p, tuitionRange: v })) }}
                      >
                        <SelectTrigger aria-label="Kisaran Biaya per Semester"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {TUITION_RANGES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {validationError && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-small text-red-600">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{validationError}</span>
                    </div>
                  )}

                  {rateLimited && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-small text-amber-700">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>Terlalu banyak permintaan. Tunggu beberapa detik.</span>
                    </div>
                  )}

                  {/* Desktop actions */}
                  <div className="hidden lg:flex gap-2.5 pt-2">
                    <Button className="flex-1" onClick={handleSearch} disabled={searching || loading}>
                      <Sparkles className="w-4 h-4" />
                      {searching ? 'Menganalisis...' : 'Cari Rekomendasi'}
                    </Button>
                    {hasSearched && (
                      <Button variant="outline" size="icon" onClick={handleReset} aria-label="Reset preferensi">
                        <RotateCcw className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Results Column */}
            <div className="lg:col-span-7">
              {searching || loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="card-soft p-5 space-y-3">
                      <Skeleton className="h-8 w-24 rounded-full" />
                      <Skeleton className="h-14 w-full rounded-2xl" />
                      <Skeleton className="h-24 w-full rounded-2xl" />
                    </div>
                  ))}
                </div>
              ) : !hasSearched ? (
                <Card variant="tinted">
                  <CardContent className="py-14 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-white border border-border text-primary flex items-center justify-center mx-auto shadow-soft">
                      <Sparkles className="w-7 h-7" />
                    </div>
                    <h2 className="text-h3 font-display text-foreground">Siap Menganalisis</h2>
                    <p className="text-body text-muted-foreground max-w-md mx-auto">
                      Pilih preferensimu lalu tekan tombol <strong>Cari Rekomendasi</strong> untuk melihat peringkat kampus terbaik.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <RecommendationResults results={results} />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom Stepper Bar (Mobile only) */}
      {!isDatabaseEmpty && (
        <div
          className="lg:hidden fixed bottom-14 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-border px-4 py-3 flex items-center gap-2.5 shadow-soft"
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
        >
          {step > 1 ? (
            <Button type="button" variant="outline" onClick={() => setStep(s => s - 1)} className="flex-1">
              <ArrowLeft className="w-4 h-4" /> Kembali
            </Button>
          ) : hasSearched ? (
            <Button type="button" variant="outline" onClick={handleReset} className="flex-1">
              <RotateCcw className="w-4 h-4" /> Reset
            </Button>
          ) : null}

          {step < 3 ? (
            <Button type="button" onClick={() => setStep(s => s + 1)} className="flex-1">
              Lanjut <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button type="button" onClick={handleSearch} disabled={searching || loading} className="flex-1">
              <Sparkles className="w-4 h-4" /> {searching ? 'Menganalisis...' : 'Cari Rekomendasi'}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
