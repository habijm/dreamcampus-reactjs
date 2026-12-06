/**
 * FeatureGate.jsx
 * ─────────────────────────────────────────────────────────────────
 * Wrapper komponen yang membaca feature flags dari DB (async).
 * Digunakan di App.jsx untuk membungkus route yang bisa dimatikan.
 *
 * Cara pakai di App.jsx:
 *   <Route path="/rekomendasi" element={
 *     <FeatureGate flag="rekomendasi">
 *       <PublicLayout><RecommendationPage /></PublicLayout>
 *     </FeatureGate>
 *   } />
 */

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Wrench } from 'lucide-react'
import { getFeatureFlags, subscribeFlags } from '@/lib/featureFlags'
import { Button } from '@/components/ui/button'
import { IconBadge } from '@/components/ui/IconBadge'

// ─── Halaman "Fitur Nonaktif" ──────────────────────────────────────
function FeatureDisabledPage() {
  return (
    <section className="hero-gradient section min-h-[75vh] flex items-center">
      <div className="page-container">
        <div className="card-soft max-w-lg mx-auto p-8 md:p-10 text-center space-y-5">
          <IconBadge icon={Wrench} size="lg" variant="soft" className="mx-auto" />
          <div className="space-y-2">
            <h1 className="text-h2 font-display text-foreground">
              Fitur Sedang Tidak Tersedia
            </h1>
            <p className="text-body text-muted-foreground max-w-prose mx-auto">
              Fitur ini sedang dinonaktifkan sementara oleh administrator. Silakan coba kembali nanti.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link to="/">Kembali ke Beranda</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/kampus">Lihat Kampus</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Loading skeleton saat cek flag ───────────────────────────────
function FlagLoadingSkeleton() {
  return (
    <div className="page-container py-12 space-y-5 animate-pulse" aria-label="Memuat halaman">
      <div className="h-8 w-52 rounded-xl bg-blue-100/70" />
      <div className="h-4 w-72 max-w-full rounded-lg bg-blue-50" />
      <div className="h-48 rounded-3xl bg-blue-50/90 border border-border" />
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════
export default function FeatureGate({ flag, children }) {
  const [status, setStatus] = useState('loading') // 'loading' | 'enabled' | 'disabled'

  useEffect(() => {
    let mounted = true

    async function checkFlag() {
      const flags = await getFeatureFlags()
      if (!mounted) return
      setStatus(flags[flag] === false ? 'disabled' : 'enabled')
    }

    checkFlag()

    // Subscribe real-time perubahan (Supabase realtime / BroadcastChannel)
    const unsub = subscribeFlags(newFlags => {
      if (!mounted) return
      setStatus(newFlags[flag] === false ? 'disabled' : 'enabled')
    })

    return () => {
      mounted = false
      unsub()
    }
  }, [flag])

  if (status === 'loading')  return <FlagLoadingSkeleton />
  if (status === 'disabled') return <FeatureDisabledPage />
  return children
}
