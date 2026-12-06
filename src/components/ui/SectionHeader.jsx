import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export function SectionHeader({
  badge,
  badgeIcon,
  title,
  accent,
  subtitle,
  align = 'center',
  light = false,
  className,
}) {
  const isCenter = align === 'center'
  return (
    <div
      className={cn(
        'space-y-3',
        isCenter ? 'text-center mx-auto max-w-2xl' : 'text-center md:text-left',
        className
      )}
    >
      {badge && (
        <Badge
          variant="pill"
          icon={badgeIcon}
          className={cn(light && 'bg-white/15 text-white border-white/25')}
        >
          {badge}
        </Badge>
      )}
      <h2
        className={cn(
          'text-h2 font-display tracking-tight',
          light ? 'text-white' : 'text-foreground'
        )}
      >
        {title}
        {accent && (
          <>
            {' '}
            <span className={cn(light ? 'text-blue-200' : 'title-accent')}>{accent}</span>
          </>
        )}
      </h2>
      {subtitle && (
        <p
          className={cn(
            'text-body-lg max-w-prose',
            isCenter && 'mx-auto',
            light ? 'text-blue-100' : 'text-muted-foreground'
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  )
}
