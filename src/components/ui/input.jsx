import * as React from "react"
import { cn } from "@/lib/utils"

const Input = React.forwardRef(({ className, type, error, ...props }, ref) => {
  const inputEl = (
    <input
      type={type}
      aria-invalid={error ? "true" : undefined}
      className={cn(
        "flex h-11 min-h-[44px] w-full rounded-xl border border-border bg-card px-3.5 py-2 text-base text-foreground ring-offset-background file:border-0 file:bg-transparent file:text-small file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-shadow duration-200",
        error && "border-red-400 focus-visible:ring-red-400",
        className
      )}
      ref={ref}
      {...props}
    />
  )

  if (!error) return inputEl

  return (
    <div className="w-full">
      {inputEl}
      <p className="mt-1.5 text-small text-red-500">{error}</p>
    </div>
  )
})
Input.displayName = "Input"

export { Input }
