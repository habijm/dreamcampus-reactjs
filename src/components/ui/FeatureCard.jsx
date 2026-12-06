import { Card, CardContent } from '@/components/ui/card'
import { IconBadge } from '@/components/ui/IconBadge'
import { cn } from '@/lib/utils'

export function FeatureCard({
  icon,
  title,
  description,
  variant = 'default',
  interactive = false,
  children,
  className,
}) {
  const isFeatured = variant === 'featured'
  return (
    <Card variant={variant} interactive={interactive} className={cn('h-full', className)}>
      <CardContent className="p-6 md:p-7 space-y-4">
        {icon && (
          <IconBadge
            icon={icon}
            size="lg"
            variant={isFeatured ? 'white' : 'soft'}
          />
        )}
        <div className="space-y-2">
          <h3
            className={cn(
              'text-h3 font-display',
              isFeatured ? 'text-white' : 'text-foreground'
            )}
          >
            {title}
          </h3>
          {description && (
            <p
              className={cn(
                'text-body leading-relaxed',
                isFeatured ? 'text-blue-100' : 'text-muted-foreground'
              )}
            >
              {description}
            </p>
          )}
        </div>
        {children}
      </CardContent>
    </Card>
  )
}
