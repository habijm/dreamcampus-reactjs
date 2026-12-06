import { cn } from '@/lib/utils'

export function FloatingCard({ children, className, ...props }) {
  return (
    <div
      className={cn(
        'rounded-3xl bg-white/95 backdrop-blur-sm border border-border p-4 md:p-5 shadow-float',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
