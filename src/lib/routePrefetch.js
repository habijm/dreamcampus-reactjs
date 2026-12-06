const prefetched = new Set()

const ROUTE_LOADERS = {
  '/': () => import('@/pages/LandingPage'),
  '/kampus': () => import('@/pages/CampusListPage'),
  '/jurusan': () => import('@/pages/JurusanInfoPage'),
  '/rekomendasi': () => import('@/pages/RecommendationPage'),
  '/bandingkan': () => import('@/pages/ComparePage'),
  '/prediksi': () => import('@/pages/PredictionPage'),
}

export function prefetchRoute(path) {
  if (prefetched.has(path)) return
  const loader = ROUTE_LOADERS[path]
  if (!loader) return
  prefetched.add(path)
  loader().catch(() => {
    prefetched.delete(path)
  })
}
