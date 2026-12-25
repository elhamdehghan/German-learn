import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * محور color مثل Progress/Button فقط متغیر --spinner را ست می‌کند؛ خودِ
 * کمان چرخان با border-(color:--spinner) رنگ می‌گیرد. افزودن رنگ تازه یک سطر است.
 */
const spinnerColorVariants = cva("", {
  variants: {
    color: {
      default: "[--spinner:var(--color-foreground)]",
      primary: "[--spinner:var(--color-primary)]",
      success: "[--spinner:var(--color-success)]",
      warning: "[--spinner:var(--color-warning)]",
      destructive: "[--spinner:var(--color-destructive)]",
    },
  },
  defaultVariants: { color: "primary" },
})

type SpinnerColor = NonNullable<
  VariantProps<typeof spinnerColorVariants>["color"]
>
type SpinnerSize = "sm" | "md" | "lg"

const SIZE_CLASS: Record<SpinnerSize, string> = {
  sm: "size-4",
  md: "size-6",
  lg: "size-8",
}

const RING_CLASS: Record<SpinnerSize, string> = {
  sm: "size-4 border-2",
  md: "size-6 border-2",
  lg: "size-8 border-[3px]",
}

type SpinnerProps = Omit<React.ComponentProps<"span">, "color"> & {
  size?: SpinnerSize
  color?: SpinnerColor
  /** حلقهٔ ایستا (track) پشتِ کمان چرخان نشان داده شود یا نه. */
  variant?: "default" | "simple"
  /** برچسب دسترس‌پذیر؛ چون نمی‌شود عنصر بی‌متن را با aria-label توصیف نکرد، پیش‌فرض «در حال بارگذاری» است. */
  label?: string
}

function Spinner({
  className,
  size = "md",
  color = "primary",
  variant = "default",
  label = "در حال بارگذاری",
  ...props
}: SpinnerProps) {
  return (
    <span
      data-slot="spinner"
      role="status"
      aria-label={label}
      className={cn(
        spinnerColorVariants({ color }),
        "relative inline-block shrink-0",
        SIZE_CLASS[size],
        className
      )}
      {...props}
    >
      {variant === "default" && (
        <span
          data-slot="spinner-track"
          className={cn(
            "absolute inset-0 rounded-full border-muted",
            RING_CLASS[size]
          )}
        />
      )}
      <span
        data-slot="spinner-arc"
        className={cn(
          "absolute inset-0 animate-spin rounded-full border-(color:--spinner) border-e-transparent",
          RING_CLASS[size]
        )}
      />
    </span>
  )
}

export { Spinner, spinnerColorVariants }
export type { SpinnerColor, SpinnerSize }
