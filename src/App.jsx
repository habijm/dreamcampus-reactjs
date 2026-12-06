import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import FeatureGate from '@/components/FeatureGate'
import { Button } from '@/components/ui/button'
import { IconBadge } from '@/components/ui/IconBadge'
import { Toaster } from '@/components/ui/toast'
import { DarkModeProvider } from '@/lib/darkMode'

// Public pages (lazy-loaded)
const LandingPage        = lazy(() => import('@/pages/LandingPage'))
const RecommendationPage = lazy(() => import('@/pages/RecommendationPage'))
const CampusListPage     = lazy(() => import('@/pages/CampusListPage'))
const CampusDetailPage   = lazy(() => import('@/pages/CampusDetailPage'))
const ComparePage        = lazy(() => import('@/pages/ComparePage'))
const PredictionPage     = lazy(() => import('@/pages/PredictionPage'))
const JurusanInfoPage    = lazy(() => import('@/pages/JurusanInfoPage'))
const StyleguidePage     = import.meta.env.DEV ? lazy(() => import('@/pages/StyleguidePage')) : null

// Admin chunk (AdminLayout + semua halaman admin digabung dalam satu lazy chunk)
const AdminRoutes = lazy(() => import('@/pages/admin/AdminRoutes'))

function PageLoader() {
  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl space-y-6 animate-pulse" aria-label="Memuat halaman">
      <div className="h-8 w-56 rounded-xl bg-blue-100/70" />
      <div className="h-4 w-80 max-w-full rounded-lg bg-blue-50" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
        <div className="h-44 rounded-2xl bg-blue-50/90 border border-blue-100/60" />
        <div className="h-44 rounded-2xl bg-blue-50/90 border border-blue-100/60" />
        <div className="h-44 rounded-2xl bg-blue-50/90 border border-blue-100/60" />
      </div>
    </div>
  )
}

function PublicLayout({ children }) {
  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-full focus:bg-primary focus:text-white focus:font-semibold focus:shadow-float"
      >
        Lewati ke konten
      </a>
      <Navbar />
      <main id="main-content" className="flex-1 pb-20 md:pb-0">
        {children}
      </main>
      <Footer />
    </div>
  )
}

// Halaman 404
function NotFoundPage() {
  return (
    <section className="hero-gradient section min-h-[70vh] flex items-center">
      <div className="page-container">
        <div className="card-soft max-w-lg mx-auto p-8 md:p-10 text-center space-y-5">
          <IconBadge icon={SearchX} size="lg" variant="soft" className="mx-auto" />
          <div className="space-y-2">
            <p className="text-small font-bold uppercase tracking-widest text-primary">404</p>
            <h1 className="text-h2 font-display text-foreground">Halaman Tidak Ditemukan</h1>
            <p className="text-body text-muted-foreground max-w-prose mx-auto">
              Halaman yang kamu cari tidak ada atau sudah dipindahkan.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link to="/">Kembali ke Beranda</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/kampus">Jelajahi Kampus</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <DarkModeProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* ── Public ── */}
            <Route path="/" element={
              <PublicLayout><LandingPage /></PublicLayout>
            } />
            <Route path="/kampus" element={
              <PublicLayout><CampusListPage /></PublicLayout>
            } />
            <Route path="/kampus/:id" element={
              <PublicLayout><CampusDetailPage /></PublicLayout>
            } />
            <Route path="/jurusan" element={
              <PublicLayout><JurusanInfoPage /></PublicLayout>
            } />

            {/* ── Feature-gated routes — baca flag dari DB ── */}
            <Route path="/rekomendasi" element={
              <FeatureGate flag="rekomendasi">
                <PublicLayout><RecommendationPage /></PublicLayout>
              </FeatureGate>
            } />
            <Route path="/bandingkan" element={
              <FeatureGate flag="bandingkan">
                <PublicLayout><ComparePage /></PublicLayout>
              </FeatureGate>
            } />
            <Route path="/prediksi" element={
              <FeatureGate flag="prediksi">
                <PublicLayout><PredictionPage /></PublicLayout>
              </FeatureGate>
            } />

            {/* ── Admin (isolated lazy chunk) ── */}
            <Route path="/admin/*" element={<AdminRoutes />} />

            {/* ── Dev-only Styleguide ── */}
            {import.meta.env.DEV && StyleguidePage && (
              <Route path="/_styleguide" element={
                <PublicLayout><StyleguidePage /></PublicLayout>
              } />
            )}

            {/* ── 404 ── */}
            <Route path="*" element={
              <PublicLayout><NotFoundPage /></PublicLayout>
            } />
          </Routes>
        </Suspense>
        <Toaster />
      </DarkModeProvider>
    </BrowserRouter>
  )
}
