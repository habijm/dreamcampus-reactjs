import { Link } from 'react-router-dom'
import { GraduationCap, Heart } from 'lucide-react'

const PAGE_LINKS = [
  { href: '/',            label: 'Beranda' },
  { href: '/rekomendasi', label: 'Rekomendasi Kampus' },
  { href: '/kampus',      label: 'Semua Kampus' },
  { href: '/jurusan',     label: 'Info Jurusan IT' },
]

const IT_TOPICS = [
  'Web Development',
  'Mobile Development',
  'Data Science',
  'Artificial Intelligence',
  'Cyber Security',
]

export default function Footer() {
  return (
    <footer
      className="text-white relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #1D4ED8 0%, #2563EB 100%)' }}
    >
      <div className="page-container py-12 md:py-16 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="sm:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 bg-white/15 border border-white/25 rounded-xl flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div className="font-display font-extrabold text-xl tracking-tight text-white">
                DreamCampus
              </div>
            </div>
            <p className="text-white/90 text-small leading-relaxed max-w-sm">
              Platform rekomendasi kampus IT untuk siswa SMA Indonesia. Bantu kamu memilih kampus dan jurusan teknologi informasi yang paling sesuai.
            </p>
          </div>

          {/* Links */}
          <div>
            <h2 className="font-display font-semibold text-small uppercase tracking-wider text-blue-50 mb-3">
              Halaman
            </h2>
            <ul className="space-y-1">
              {PAGE_LINKS.map(link => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="min-h-[44px] inline-flex items-center text-small text-blue-100 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* IT Fields */}
          <div>
            <h2 className="font-display font-semibold text-small uppercase tracking-wider text-blue-50 mb-3">
              Bidang IT
            </h2>
            <ul className="space-y-1">
              {IT_TOPICS.map(field => (
                <li key={field}>
                  <Link
                    to={`/rekomendasi?field=${encodeURIComponent(field)}`}
                    className="min-h-[44px] inline-flex items-center text-small text-blue-100 hover:text-white transition-colors"
                  >
                    {field}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-caption text-white/90">
          <p>© {new Date().getFullYear()} DreamCampus. Seluruh hak cipta dilindungi.</p>
          <p className="flex items-center gap-1">
            Dibuat dengan <Heart className="w-3.5 h-3.5 text-red-300 fill-red-300" /> untuk siswa SMA Indonesia
          </p>
        </div>
      </div>

      {/* Dekorasi brand besar transparan (disembunyikan di layar kecil) */}
      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none select-none font-display font-extrabold text-[11vw] leading-[0.82] tracking-tight text-white/[0.06] text-center pb-2"
      >
        DreamCampus
      </div>
    </footer>
  )
}
