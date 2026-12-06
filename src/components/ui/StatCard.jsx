import { Card, CardContent } from '@/components/ui/card'
import { IconBadge } from '@/components/ui/IconBadge'
import { cn } from '@/lib/utils'

export function StatCard({
  icon,
  value,
  label,
  hint,
  variant = 'default',
  className,
}) {
  return (
    <Card variant={variant} className={cn('rounded-2xl', className)}>
      <CardContent className="p-5 flex items-center gap-4">
        {icon && <IconBadge icon={icon} size="md" variant={variant === 'featured' ? 'white' : 'soft'} />}
        <div className="min-w-0">
          <div className={cn(
            'font-display font-extrabold text-2xl leading-tight',
            variant === 'featured' ? 'text-white' : 'text-foreground'
          )}>
            {value}
          </div>
          <div className={cn(
            'text-small font-medium',
            variant === 'featured' ? 'text-blue-100' : 'text-muted-foreground'
          )}>
            {label}
          </div>
          {hint && (
            <div className={cn(
              'text-caption mt-0.5',
              variant === 'featured' ? 'text-blue-100/80' : 'text-muted-foreground'
            )}>
              {hint}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
