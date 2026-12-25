import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { ChevronEndIcon } from "@/components/icons"

const iconTileVariants = cva("flex shrink-0 items-center justify-center rounded-xl [&>svg]:size-[50%] [&>img]:size-full [&>img]:rounded-[inherit] [&>img]:object-cover", {
  variants: {
    tone: {
      neutral: "bg-muted text-foreground",
      primary: "bg-primary-subtle text-primary-subtle-foreground",
      success: "bg-success-subtle text-success-subtle-foreground",
      warning: "bg-warning-subtle text-warning-subtle-foreground",
      destructive: "bg-destructive-subtle text-destructive-subtle-foreground",
      info: "bg-info-subtle text-info-subtle-foreground",
      violet: "bg-violet-subtle text-violet-subtle-foreground",
      indigo: "bg-indigo-subtle text-indigo-subtle-foreground",
      cyan: "bg-cyan-subtle text-cyan-subtle-foreground",
      orange: "bg-orange-subtle text-orange-subtle-foreground",
      pink: "bg-pink-subtle text-pink-subtle-foreground",
    },
    size: {
      sm: "size-9",
      md: "size-11",
      lg: "size-14",
    },
  },
  defaultVariants: { tone: "neutral", size: "md" },
})

/** کاشی رنگیِ آیکون یا تصویر؛ ته‌رنگ و متن از جفت‌رنگ‌های سنجیده‌شدهٔ subtle می‌آید، نه opacity. */
function IconTile({ className, tone, size, ...props }: React.ComponentProps<"span"> & VariantProps<typeof iconTileVariants>) {
  return <span data-slot="icon-tile" aria-hidden className={cn(iconTileVariants({ tone, size }), className)} {...props} />
}

/** کادرِ فهرست: کارتِ گرد با جداکنندهٔ بینِ ردیف‌ها. */
function ListGroup({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="list-group" className={cn("flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-card px-4", className)} {...props} />
}

/**
 * ردیفِ فهرست: عنصرِ ابتدایی (کاشی یا آواتار)، عنوان و زیرعنوان، و مقدارِ انتهایی.
 * برای حساب‌ها، تراکنش‌ها، مخاطبان و تنظیمات؛ با asChild می‌شود لینک یا دکمه باشد.
 */
function ListRow({ className, leading, title, subtitle, trailing, trailingSubtitle, chevron = false, ...props }: Omit<React.ComponentProps<"li">, "title"> & {
  /** فلشِ «جزئیات» در انتهای ردیف؛ جهتش خودکار با راست‌به‌چپ یا چپ‌به‌راست عوض می‌شود. */
  chevron?: boolean
  leading?: React.ReactNode
  title: React.ReactNode
  subtitle?: React.ReactNode
  trailing?: React.ReactNode
  trailingSubtitle?: React.ReactNode
}) {
  return (
    <li data-slot="list-row" className={cn("flex min-w-0 items-center gap-3 py-3.5", className)} {...props}>
      {leading}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium">{title}</span>
        {subtitle ? <span className="truncate text-xs text-muted-foreground">{subtitle}</span> : null}
      </span>
      {trailing || trailingSubtitle ? (
        <span className="flex shrink-0 flex-col items-end gap-0.5">
          {trailing ? <span className="text-sm font-semibold tabular-nums">{trailing}</span> : null}
          {trailingSubtitle ? <span className="text-xs text-muted-foreground">{trailingSubtitle}</span> : null}
        </span>
      ) : null}
      {chevron ? <ChevronEndIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" /> : null}
    </li>
  )
}

export { IconTile, ListGroup, ListRow, iconTileVariants }
