import { Link } from 'react-router-dom'
import { ArrowRight, Building2, RefreshCw } from 'lucide-react'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { CampusCard } from '@/components/campus/CampusCard'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/misc'

function SkeletonCampusCard() {
  return (
    <div className="card-soft p-6 space-y-4">
      <div className="flex gap-3">
        <Skeleton className="w-14 h-14 rounded-xl flex-shrink-0" />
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

export default function FeaturedCampusesSection({ campuses = [], loading = false }) {
  return (
    <section className="section bg-white border-t border-border">
      <div className="page-container space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <SectionHeader
            badge="Kampus Terpilih"
            title="Kampus Unggulan"
            accent="IT"
            subtitle="Kampus terbaik dengan program studi teknologi informasi terakreditasi."
            align="left"
          />
          {!loading && campuses.length > 0 && (
            <Button asChild variant="outline" className="self-center md:self-auto">
              <Link to="/kampus">
                Lihat Semua Kampus <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCampusCard key={i} />
            ))}
          </div>
        ) : campuses.length === 0 ? (
          <div className="card-soft p-10 text-center space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto">
              <Building2 className="w-8 h-8" />
            </div>
            <h3 className="text-h3 font-display">Data Kampus Belum Tersedia</h3>
            <p className="text-body text-muted-foreground">
              Database kampus sedang dipersiapkan. Silakan cek halaman daftar kampus.
            </p>
            <div className="flex justify-center gap-3">
              <Button variant="outline" onClick={() => window.location.reload()}>
                <RefreshCw className="w-4 h-4" /> Muat Ulang
              </Button>
              <Button asChild>
                <Link to="/kampus">Cek Kampus</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-3 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:overflow-visible md:pb-0">
            {campuses.map(campus => (
              <div key={campus.id} className="min-w-[82vw] sm:min-w-[320px] md:min-w-0 snap-start">
                <CampusCard campus={campus} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
