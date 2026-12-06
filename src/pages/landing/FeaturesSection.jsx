import { Link } from 'react-router-dom'
import {
  Sparkles, GitCompare, TrendingUp, BookOpen, ArrowRight,
  Globe, Smartphone, BarChart3, Brain, Shield, Palette, Network,
} from 'lucide-react'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { FeatureCard } from '@/components/ui/FeatureCard'

const FEATURES = [
  {
    title: 'Rekomendasi Personal',
    description: 'Algoritma Content-Based Filtering mencocokkan minat IT, lokasi, akreditasi, dan biaya.',
    icon: Sparkles,
    href: '/rekomendasi',
    featured: true,
  },
  {
    title: 'Bandingkan Kampus',
    description: 'Evaluasi hingga beberapa kampus sekaligus secara berdampingan untuk keputusan tepat.',
    icon: GitCompare,
    href: '/bandingkan',
    featured: false,
  },
  {
    title: 'Prediksi Peluang',
    description: 'Simulasi estimasi peluang diterima berdasarkan jalur seleksi dan nilai rapormu.',
    icon: TrendingUp,
    href: '/prediksi',
    featured: false,
  },
  {
    title: 'Info Jurusan IT',
    description: 'Pelajari prospek karier, mata kuliah inti, dan konsentrasi bidang di jurusan IT.',
    icon: BookOpen,
    href: '/jurusan',
    featured: false,
  },
]

const IT_FIELDS = [
  { icon: Globe,      label: 'Web Development' },
  { icon: Smartphone, label: 'Mobile Development' },
  { icon: BarChart3,  label: 'Data Science' },
  { icon: Brain,      label: 'Artificial Intelligence' },
  { icon: Shield,     label: 'Cyber Security' },
  { icon: Palette,    label: 'UI/UX Design' },
  { icon: Network,    label: 'Network Engineering' },
]

export default function FeaturesSection() {
  return (
    <section className="section bg-white border-y border-border">
      <div className="page-container space-y-12">
        <SectionHeader
          badge="Fitur Utama"
          badgeIcon={Sparkles}
          title="Semua Alat untuk"
          accent="Memilih Kampus"
          subtitle="Dirancang untuk membantu siswa SMA mengambil keputusan kuliah IT berbasis data."
        />

        {/* 4 Feature Cards (AirLume-inspired: first card solid blue, rest white) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map(feat => (
            <FeatureCard
              key={feat.title}
              variant={feat.featured ? 'featured' : 'default'}
              interactive
              icon={feat.icon}
              title={feat.title}
              description={feat.description}
            >
              <div className="pt-2">
                <Link
                  to={feat.href}
                  className={`inline-flex items-center gap-1.5 text-small font-semibold min-h-[44px] ${
                    feat.featured ? 'text-white hover:text-blue-100' : 'text-primary hover:text-primary-hover'
                  }`}
                >
                  Pelajari <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </FeatureCard>
          ))}
        </div>

        {/* Bidang IT: chip biru seragam, horizontal snap di mobile */}
        <div className="space-y-4 pt-2">
          <p className="text-center text-small font-semibold text-muted-foreground">
            Jelajahi berdasarkan bidang IT
          </p>
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-2 md:flex-wrap md:justify-center md:overflow-visible md:pb-0">
            {IT_FIELDS.map(({ icon: Icon, label }) => (
              <Link
                key={label}
                to={`/rekomendasi?field=${encodeURIComponent(label)}`}
                className="snap-start flex-shrink-0 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-primary-soft text-primary border border-border text-small font-semibold hover:bg-blue-100 transition-colors"
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
