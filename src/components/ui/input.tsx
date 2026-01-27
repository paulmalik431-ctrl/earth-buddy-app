import * as React from "react"
import { cn } from "@/lib/utils"

export interface InputProps extends React.ComponentProps<"input"> {
  /** Icon to show at the start */
  startIcon?: React.ReactNode
  /** Icon to show at the end */
  endIcon?: React.ReactNode
  /** Error state */
  error?: boolean
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, startIcon, endIcon, error, ...props }, ref) => {
    return (
      <div className="relative">
        {startIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {startIcon}
          </div>
        )}
        <input
          type={type}
          className={cn(
            // Base styles - dark background, light border
            "flex h-10 w-full rounded-xl border bg-input px-3 py-2",
            "text-sm text-foreground",
            "transition-all duration-200",
            // Border color
            "border-border",
            // Placeholder - gray text
            "placeholder:text-muted-foreground",
            // Focus - green border
            "focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary",
            // Disabled
            "disabled:cursor-not-allowed disabled:opacity-50",
            // File input
            "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
            // Error state
            error ? "border-destructive focus:ring-destructive" : "border-input",
            // Padding for icons
            startIcon && "pl-10",
            endIcon && "pr-10",
            className
          )}
          ref={ref}
          {...props}
        />
        {endIcon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {endIcon}
          </div>
        )}
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input }
