import * as React from "react"
import { cva } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        destructive: "border-transparent bg-destructive text-destructive-foreground",
        outline: "border-border text-foreground bg-card",
        pill: "border-border bg-primary-soft/90 text-primary px-3.5 py-1 text-small",
        success: "border-emerald-500/25 bg-emerald-500/10 text-emerald-600",
        warning: "border-amber-500/25 bg-amber-500/10 text-amber-600",
        info: "border-border bg-primary-soft text-primary",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Badge({ className, variant, icon: Icon, children, ...props }) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props}>
      {Icon && <Icon className="w-3.5 h-3.5 flex-shrink-0" />}
      {children}
    </div>
  )
}

export { Badge, badgeVariants }
