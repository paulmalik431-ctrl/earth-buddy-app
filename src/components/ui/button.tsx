import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "text-sm font-medium select-none",
    "ring-offset-background transition-all duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    "disabled:pointer-events-none disabled:opacity-50",
    // Enhanced press feedback - instant visual response
    "active:scale-[0.97] active:transition-none",
    "touch-manipulation", // Prevents 300ms delay on mobile
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        // Primary gradient: Top #00E676 → Bottom #00C853
        default: [
          "btn-gradient",
        ].join(" "),
        // Danger: Dark red bg with red text
        destructive: [
          "btn-danger",
        ].join(" "),
        // Secondary outline: Dark bg with green border
        outline: [
          "btn-secondary-outline",
        ].join(" "),
        secondary: [
          "bg-secondary text-secondary-foreground rounded-[14px]",
          "hover:bg-secondary/80",
        ].join(" "),
        ghost: [
          "hover:bg-muted hover:text-foreground rounded-[14px]",
        ].join(" "),
        link: [
          "text-primary underline-offset-4",
          "hover:underline",
        ].join(" "),
        // Eco-specific variants - Primary gradient with glow
        hero: [
          "btn-gradient",
          "shadow-lg hover:shadow-xl",
          "hover:scale-[1.02]",
        ].join(" "),
        eco: [
          "btn-gradient",
          "eco-glow-sm hover:eco-glow",
        ].join(" "),
        glass: [
          "bg-muted/50 rounded-[14px]",
          "text-foreground border border-border/30",
          "hover:bg-muted",
        ].join(" "),
        success: [
          "btn-gradient",
        ].join(" "),
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3 text-xs",
        lg: "h-12 px-6 text-base",
        xl: "h-14 px-8 text-lg",
        icon: "h-10 w-10 rounded-[14px]",
        "icon-sm": "h-8 w-8 rounded-[12px]",
        "icon-lg": "h-12 w-12 rounded-[14px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? (
          <>
            <svg
              className="animate-spin h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Loading...</span>
          </>
        ) : (
          children
        )}
      </Comp>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
