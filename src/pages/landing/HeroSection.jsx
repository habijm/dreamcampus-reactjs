import { Link } from 'react-router-dom'
import { Sparkles, Building2, MapPin, Banknote, Award } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FloatingCard } from '@/components/ui/FloatingCard'
import { IconBadge } from '@/components/ui/IconBadge'

export default function HeroSection() {
  return (
    <section className="bg-white px-2 sm:px-3 md:px-4 pt-2 pb-0">
      <div className="hero-beams relative overflow-hidden isolate rounded-[28px] md:rounded-[36px] w-full py-12 sm:py-16 md:py-20 pb-16 md:pb-24">
        <div className="page-container relative z-10 space-y-12 md:space-y-14">
        {/* Copy & CTA */}
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <Badge variant="pill" icon={Sparkles}>
            Rekomendasi kampus IT berbasis data
          </Badge>

          <h1 className="text-display font-display text-foreground">
            Temukan Kampus IT <span className="title-accent">Impianmu</span>
          </h1>

          <p className="text-body-lg text-muted-foreground max-w-xl mx-auto line-clamp-2 sm:line-clamp-none">
            Bandingkan kampus IT terbaik di Indonesia, hitung kecocokan jurusan, dan rencanakan kuliahmu dengan data yang jelas.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link to="/rekomendasi">
                <Sparkles className="w-4 h-4" />
                Mulai Rekomendasi
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto bg-white border-primary/40 hover:bg-primary-softer">
              <Link to="/kampus">Lihat Kampus</Link>
            </Button>
          </div>
        </div>

        {/* 3 Floating UI Preview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 max-w-4xl mx-auto items-center md:translate-y-6">
          {/* Card 1: Match Score (92%) */}
          <FloatingCard className="-rotate-2 md:rotate-0 motion-reduce:rotate-0 animate-float">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: 'conic-gradient(#2563EB 0deg 331deg, #EAF1FF 331deg 360deg)' }}
              >
                <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center font-display font-extrabold text-small text-primary">
                  92%
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-small font-semibold text-foreground">Skor Kecocokan</p>
                <p className="text-small text-muted-foreground truncate">AI &amp; Web Development</p>
                <span className="inline-block mt-1 text-caption font-semibold text-primary bg-primary-soft px-2.5 py-0.5 rounded-full">
                  Sangat Cocok
                </span>
              </div>
            </div>
          </FloatingCard>

          {/* Card 2: Campus Preview */}
          <FloatingCard className="rotate-2 md:rotate-0 motion-reduce:rotate-0">
            <div className="flex items-start gap-3.5">
              <IconBadge icon={Building2} size="md" variant="solid" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-small font-bold text-foreground truncate">Institut Teknologi Bandung</p>
                  <span className="px-2 py-0.5 rounded-full text-caption font-semibold bg-blue-900 text-white flex-shrink-0">
                    Unggul
                  </span>
                </div>
                <p className="text-small text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  Bandung, Jawa Barat
                </p>
                <p className="text-small text-muted-foreground flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  PTN · Informatika &amp; STI
                </p>
              </div>
            </div>
          </FloatingCard>

          {/* Card 3: Tuition Estimate (desktop) */}
          <FloatingCard className="hidden md:block">
            <div className="flex items-center gap-3.5">
              <IconBadge icon={Banknote} size="md" variant="soft" />
              <div className="min-w-0">
                <p className="text-small font-semibold text-foreground">Estimasi Biaya</p>
                <p className="font-display font-bold text-base text-primary">
                  Rp 5 jt – 12 jt
                </p>
                <p className="text-small text-muted-foreground">per semester · Beasiswa tersedia</p>
              </div>
            </div>
          </FloatingCard>
        </div>
      </div>
      </div>
    </section>
  )
}
