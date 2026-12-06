import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  MapPin, Award, Globe, Banknote, Calendar, Users,
  ArrowLeft, ExternalLink, BookOpen, Sparkles, GitCompare, Building2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/misc'
import { useCampusDetailQuery, useMajorsQuery } from '@/hooks/useCampusQueries'
import { formatCurrency, getAccreditationColor, cn } from '@/lib/utils'
import { getSafeErrorMessage, isSafeUrl, sanitizeUrl } from '@/lib/security'

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 bg-primary-soft rounded-xl flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <div>
        <p className="text-small text-muted-foreground">{label}</p>
        <div className="text-body font-semibold text-foreground">{value}</div>
      </div>
    </div>
  )
}

export default function CampusDetailPage() {
  const { id } = useParams()
  const [logoError, setLogoError] = useState(false)
  const campusQuery = useCampusDetailQuery(id)
  const majorsQuery = useMajorsQuery(id)

  const campus  = campusQuery.data || null
  const majors  = majorsQuery.data?.data || []
  const loading = campusQuery.isLoading || majorsQuery.isLoading
  const error   = campusQuery.error ? getSafeErrorMessage(campusQuery.error, 'Gagal memuat data kampus.') : null

  if (loading) {
    return (
      <div className="page-container py-10 space-y-6">
        <Skeleton className="h-8 w-44" />
        <div className="card-soft p-6 flex items-center gap-4">
          <Skeleton className="w-20 h-20 rounded-2xl flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
        <Skeleton className="h-56 w-full rounded-3xl" />
      </div>
    )
  }

  if (error || !campus) {
    return (
      <section className="hero-gradient section min-h-[70vh] flex items-center">
        <div className="page-container">
          <div className="card-soft max-w-md mx-auto p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto">
              <Building2 className="w-8 h-8" />
            </div>
            <h1 className="text-h3 font-display">Kampus Tidak Ditemukan</h1>
            <p className="text-body text-muted-foreground">{error || 'Data kampus tidak tersedia.'}</p>
            <Button asChild>
              <Link to="/kampus">Kembali ke Daftar Kampus</Link>
            </Button>
          </div>
        </div>
      </section>
    )
  }

  const hasWebsite = isSafeUrl(campus.website)

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-12">
      {/* Hero Header */}
      <section className="hero-gradient py-8 md:py-12 border-b border-border">
        <div className="page-container space-y-6">
          <Button asChild variant="outline" size="sm">
            <Link to="/kampus">
              <ArrowLeft className="w-4 h-4" /> Semua Kampus
            </Link>
          </Button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {isSafeUrl(campus.logo_url) && !logoError ? (
              <img
                src={sanitizeUrl(campus.logo_url)}
                alt={campus.name}
                width={80}
                height={80}
                loading="lazy"
                decoding="async"
                onError={() => setLogoError(true)}
                className="w-20 h-20 rounded-2xl object-contain bg-white p-2 border border-border shadow-soft flex-shrink-0"
              />
            ) : (
              <div className="w-20 h-20 bg-primary-soft text-primary border border-border rounded-2xl flex items-center justify-center font-display font-bold text-2xl shadow-soft flex-shrink-0">
                {campus.short_name?.slice(0, 3) || campus.name.slice(0, 2).toUpperCase()}
              </div>
            )}

            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn('px-3 py-0.5 rounded-full text-small font-semibold border', getAccreditationColor(campus.accreditation))}>
                  Akreditasi {campus.accreditation}
                </span>
                <Badge variant="pill">{campus.type}</Badge>
              </div>
              <h1 className="text-h2 font-display text-foreground">{campus.name}</h1>
              <p className="text-body text-muted-foreground flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
                <span>{campus.location}, {campus.province}</span>
              </p>
            </div>

            <div className="hidden md:flex items-center gap-2.5 flex-shrink-0">
              <Button asChild variant="outline">
                <Link to={`/bandingkan?campuses=${campus.id}`}>
                  <GitCompare className="w-4 h-4" /> Bandingkan
                </Link>
              </Button>
              {hasWebsite && (
                <Button asChild>
                  <a href={sanitizeUrl(campus.website)} target="_blank" rel="noopener noreferrer">
                    Kunjungi Website <ExternalLink className="w-4 h-4" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Tabs Content */}
      <div className="page-container py-8">
        <Tabs defaultValue="ringkasan" className="space-y-6">
          <div className="overflow-x-auto pb-1">
            <TabsList className="inline-flex w-max min-w-full sm:min-w-0">
              <TabsTrigger value="ringkasan" className="min-h-[40px]">Ringkasan</TabsTrigger>
              <TabsTrigger value="jurusan" className="min-h-[40px]">Jurusan ({majors.length})</TabsTrigger>
              <TabsTrigger value="biaya" className="min-h-[40px]">Biaya &amp; Fakta</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="ringkasan" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Tentang {campus.short_name || campus.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-body text-muted-foreground leading-relaxed max-w-prose">
                  {campus.description || 'Deskripsi kampus belum tersedia.'}
                </p>
                {campus.it_focus?.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <p className="text-small font-semibold text-foreground">Fokus Bidang IT</p>
                    <div className="flex flex-wrap gap-2">
                      {campus.it_focus.map(field => (
                        <Badge key={field} variant="info" className="px-3 py-1 text-small">
                          {field}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="jurusan" className="space-y-4">
            {majors.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-body text-muted-foreground">
                  Data jurusan belum tersedia.
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {majors.map(major => (
                  <Card key={major.id}>
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <BookOpen className="w-4 h-4 text-primary flex-shrink-0" />
                            <h3 className="font-display font-semibold text-base text-foreground">{major.name}</h3>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{major.degree}</Badge>
                            {major.accreditation && (
                              <span className={cn('px-2.5 py-0.5 rounded-full text-caption font-semibold border', getAccreditationColor(major.accreditation))}>
                                {major.accreditation}
                              </span>
                            )}
                          </div>
                        </div>
                        {major.tuition_per_semester && (
                          <p className="text-small font-semibold text-primary flex-shrink-0">
                            {formatCurrency(major.tuition_per_semester)}/sem
                          </p>
                        )}
                      </div>
                      {major.it_fields?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {major.it_fields.map(f => (
                            <Badge key={f} variant="info" className="text-caption px-2.5 py-0.5">{f}</Badge>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="biaya">
            <Card>
              <CardHeader>
                <CardTitle>Informasi Biaya &amp; Profil Kampus</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <InfoRow
                  icon={Banknote}
                  label="Estimasi Biaya Kuliah"
                  value={
                    campus.min_tuition === 0
                      ? `Gratis – ${formatCurrency(campus.max_tuition)}/semester`
                      : `${formatCurrency(campus.min_tuition)} – ${formatCurrency(campus.max_tuition)}/semester`
                  }
                />
                <InfoRow icon={Award} label="Akreditasi" value={campus.accreditation} />
                {campus.established_year && (
                  <InfoRow icon={Calendar} label="Tahun Berdiri" value={campus.established_year} />
                )}
                {campus.student_count && (
                  <InfoRow icon={Users} label="Jumlah Mahasiswa" value={`${campus.student_count.toLocaleString('id-ID')}+`} />
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="pt-6 hidden md:block">
          <Button asChild variant="soft">
            <Link to="/rekomendasi">
              <Sparkles className="w-4 h-4" /> Lihat Rekomendasi Kampus Lain
            </Link>
          </Button>
        </div>
      </div>

      {/* Sticky Bottom CTA on Mobile */}
      <div
        className="md:hidden fixed bottom-14 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-border px-4 py-3 flex items-center gap-2.5 shadow-soft"
        style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
      >
        <Button asChild variant="outline" className="flex-1">
          <Link to={`/bandingkan?campuses=${campus.id}`}>
            <GitCompare className="w-4 h-4" /> Bandingkan
          </Link>
        </Button>
        {hasWebsite ? (
          <Button asChild className="flex-1">
            <a href={sanitizeUrl(campus.website)} target="_blank" rel="noopener noreferrer">
              Kunjungi Website <ExternalLink className="w-4 h-4" />
            </a>
          </Button>
        ) : (
          <Button asChild className="flex-1">
            <Link to="/rekomendasi">
              <Sparkles className="w-4 h-4" /> Rekomendasi
            </Link>
          </Button>
        )}
      </div>
    </div>
  )
}
