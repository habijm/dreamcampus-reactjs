import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function CtaBand() {
  return (
    <section className="section bg-white">
      <div className="page-container">
        <div className="rounded-3xl gradient-primary text-white p-8 sm:p-12 md:p-14 relative overflow-hidden shadow-float">
          {/* Pola kotak halus transparan */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.22) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          <div className="relative z-10 max-w-2xl mx-auto text-center space-y-5">
            <h2 className="text-h2 font-display text-white">
              Siap Menemukan Kampus IT Terbaik untuk Masa Depanmu?
            </h2>
            <p className="text-body-lg text-blue-100 max-w-prose mx-auto">
              Mulai analisis preferensimu dalam hitungan menit — gratis dan tanpa perlu membuat akun.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button asChild size="lg" variant="white" className="w-full sm:w-auto">
                <Link to="/rekomendasi">
                  Mulai Rekomendasi Sekarang
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
