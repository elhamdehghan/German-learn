import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Slot } from "@/lib/primitives/slot"

/**
 * پریمیتیوِ ظرفِ خنثیِ زیرِ Card — بدون سرصفحه/بدنه/پاصفحه، فقط سه سطح
 * ارتفاع بصری. کامپوننت‌هایی مثل Textarea با variant="secondary" فرض
 * می‌کنند داخل flat/outline قرار می‌گیرند (بدون سایهٔ خودشان).
 */
const surfaceVariants = cva("rounded-lg", {
  variants: {
    variant: {
      elevated: "border border-border bg-card shadow-card",
      flat: "border border-border bg-muted",
      outline: "border border-border bg-background",
    },
  },
  defaultVariants: { variant: "elevated" },
})

type SurfaceProps = React.ComponentProps<"div"> &
  VariantProps<typeof surfaceVariants> & {
    asChild?: boolean
  }

function Surface({ className, variant = "elevated", asChild = false, ...props }: SurfaceProps) {
  const Comp = asChild ? Slot : "div"
  return (
    <Comp
      data-slot="surface"
      data-variant={variant}
      className={cn(surfaceVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Surface, surfaceVariants, type SurfaceProps }
