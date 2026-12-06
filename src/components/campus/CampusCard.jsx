import { memo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Award, Banknote, ArrowRight, GitCompare } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn, formatCurrency, getAccreditationColor } from '@/lib/utils'
import { isSafeUrl, sanitizeUrl } from '@/lib/security'

function CampusLogo({ campus, size = 'md' }) {
  const [imgError, setImgError] = useState(false)
  const sizes = { sm: 'w-10 h-10 text-small', md: 'w-14 h-14 text-base', lg: 'w-20 h-20 text-xl' }
  const px = size === 'sm' ? 40 : size === 'lg' ? 80 : 56
  if (isSafeUrl(campus.logo_url) && !imgError) {
    return (
      <img
        src={sanitizeUrl(campus.logo_url)}
        alt={campus.name}
        width={px}
        height={px}
        loading="lazy"
        decoding="async"
        onError={() => setImgError(true)}
        className={cn('rounded-2xl object-contain bg-white border border-border flex-shrink-0', sizes[size])}
      />
    )
  }
  return (
    <div
      className={cn(
        'rounded-2xl bg-primary-soft text-primary border border-border flex items-center justify-center font-bold font-display flex-shrink-0',
        sizes[size]
      )}
    >
      {campus.short_name?.slice(0, 3) || campus.name?.slice(0, 2).toUpperCase() || 'IT'}
    </div>
  )
}

export const CampusCard = memo(function CampusCard({ campus, showScore = false }) {
  return (
    <Card interactive className="overflow-hidden flex flex-col h-full">
      {showScore && campus.score !== undefined && (
        <div className="h-1.5 w-full bg-primary-soft">
          <div
            className="h-full bg-primary transition-all duration-500"
            style={{ width: `${campus.score}%` }}
          />
        </div>
      )}

      <CardContent className="p-5 md:p-6 flex flex-col flex-1 gap-4">
        {/* Header */}
        <div className="flex items-start gap-3.5">
          <CampusLogo campus={campus} />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display font-semibold text-foreground text-base leading-snug line-clamp-2">
                  {campus.name}
                </h3>
                <p className="text-small text-muted-foreground mt-0.5 truncate">
                  {campus.short_name ? `${campus.short_name} · ` : ''}{campus.type}
                </p>
              </div>
              {showScore && campus.score !== undefined && (
                <div className="flex-shrink-0 font-display font-extrabold text-lg text-primary">
                  {campus.score}%
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="space-y-2 text-small text-muted-foreground">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
            <span className="truncate">{campus.location}, {campus.province}</span>
          </div>
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-primary flex-shrink-0" />
            <span className={cn('px-2.5 py-0.5 rounded-full text-caption font-semibold border', getAccreditationColor(campus.accreditation))}>
              {campus.accreditation}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Banknote className="w-4 h-4 text-primary flex-shrink-0" />
            <span className="truncate">
              {campus.min_tuition === 0 ? 'Gratis' : formatCurrency(campus.min_tuition)}
              {campus.max_tuition > 0 && campus.min_tuition !== campus.max_tuition && ` – ${formatCurrency(campus.max_tuition)}`}
              /sem
            </span>
          </div>
        </div>

        {/* IT Focus Tags */}
        {campus.it_focus?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {campus.it_focus.slice(0, 3).map(field => (
              <Badge key={field} variant="info" className="text-caption px-2.5 py-0.5">
                {field}
              </Badge>
            ))}
            {campus.it_focus.length > 3 && (
              <Badge variant="secondary" className="text-caption px-2.5 py-0.5">
                +{campus.it_focus.length - 3}
              </Badge>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="mt-auto pt-1 flex items-center gap-2">
          <Button asChild variant="outline" className="flex-1">
            <Link to={`/kampus/${campus.id}`}>
              Detail <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="soft"
            size="icon"
            aria-label={`Bandingkan ${campus.name}`}
            title="Tambah ke perbandingan"
          >
            <Link to={`/bandingkan?campuses=${campus.id}`}>
              <GitCompare className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
})

export { CampusLogo }
