import { useState } from 'react'
import { MOCK_CAMPUSES } from '@/lib/mockData'
import { isSafeUrl, sanitizeUrl } from '@/lib/security'

function StripLogoItem({ campus }) {
  const [imgError, setImgError] = useState(false)
  const initials = campus.short_name?.slice(0, 4) || campus.name?.slice(0, 3).toUpperCase() || 'IT'

  return (
    <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-card border border-border grayscale hover:grayscale-0 transition-all duration-200 flex-shrink-0">
      {isSafeUrl(campus.logo_url) && !imgError ? (
        <img
          src={sanitizeUrl(campus.logo_url)}
          alt={campus.name}
          width={28}
          height={28}
          loading="lazy"
          decoding="async"
          onError={() => setImgError(true)}
          className="w-7 h-7 rounded-lg object-contain bg-white"
        />
      ) : (
        <span className="w-7 h-7 rounded-lg bg-primary-soft text-primary font-display font-bold text-caption flex items-center justify-center">
          {initials}
        </span>
      )}
      <span className="text-small font-semibold text-foreground whitespace-nowrap">
        {campus.short_name || campus.name}
      </span>
    </div>
  )
}

export default function TrustedStrip({ campuses = [] }) {
  const items = (campuses.length > 0 ? campuses : MOCK_CAMPUSES).slice(0, 6)

  return (
    <section className="py-10 bg-white border-y border-border overflow-hidden">
      <div className="page-container space-y-5">
        <p className="text-center text-small font-medium text-muted-foreground">
          Data terkurasi dari kampus IT unggulan di Indonesia
        </p>

        {/* Mobile: CSS marquee */}
        <div className="md:hidden overflow-hidden">
          <div className="marquee-track flex gap-3">
            {[...items, ...items].map((campus, idx) => (
              <StripLogoItem key={`${campus.id}-${idx}`} campus={campus} />
            ))}
          </div>
        </div>

        {/* Desktop: 6-column grid */}
        <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-6 gap-3">
          {items.map(campus => (
            <StripLogoItem key={campus.id} campus={campus} />
          ))}
        </div>
      </div>
    </section>
  )
}
