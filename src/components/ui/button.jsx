import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority"
import { ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default: "gradient-primary text-primary-foreground shadow-soft hover:opacity-95 hover:shadow-float",
        soft: "bg-primary-soft text-primary hover:bg-blue-100",
        outline: "border border-primary/40 text-primary bg-card hover:bg-primary-soft",
        white: "bg-white text-primary hover:bg-primary-softer shadow-soft",
        secondary: "bg-secondary text-secondary-foreground hover:bg-blue-100",
        destructive: "bg-destructive text-destructive-foreground hover:bg-red-600",
        ghost: "hover:bg-primary-soft hover:text-primary",
        link: "text-primary underline-offset-4 hover:underline",
        gradient: "gradient-primary text-white shadow-soft hover:opacity-95 hover:shadow-float",
      },
      size: {
        default: "min-h-[44px] h-11 px-5 py-2",
        sm: "h-10 px-4 text-small",
        lg: "min-h-[44px] h-12 px-7 text-base",
        xl: "min-h-[48px] h-14 px-9 text-lg",
        icon: "h-11 w-11 p-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, withArrow = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    if (asChild) {
      return (
        <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}>
          {children}
        </Comp>
      )
    }
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }), withArrow && "pr-2.5")}
        ref={ref}
        {...props}
      >
        {children}
        {withArrow && (
          <span className="w-7 h-7 rounded-full bg-white text-primary inline-flex items-center justify-center flex-shrink-0 shadow-sm">
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        )}
      </Comp>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
