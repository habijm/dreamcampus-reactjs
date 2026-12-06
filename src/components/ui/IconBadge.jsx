import { cn } from '@/lib/utils'

const SIZE_MAP = {
  sm: 'w-9 h-9 rounded-xl',
  md: 'w-12 h-12 rounded-2xl',
  lg: 'w-14 h-14 rounded-2xl',
}

const ICON_SIZE_MAP = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
}

const VARIANT_MAP = {
  soft: 'bg-primary-soft text-primary border border-border',
  solid: 'gradient-primary text-white shadow-soft',
  white: 'bg-white/20 text-white border border-white/25',
}

export function IconBadge({
  icon: Icon,
  size = 'md',
  variant = 'soft',
  className,
  iconClassName,
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center justify-center flex-shrink-0',
        SIZE_MAP[size] || SIZE_MAP.md,
        VARIANT_MAP[variant] || VARIANT_MAP.soft,
        className
      )}
    >
      {Icon && <Icon className={cn(ICON_SIZE_MAP[size] || ICON_SIZE_MAP.md, iconClassName)} />}
    </div>
  )
}
