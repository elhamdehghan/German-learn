import * as React from "react"

import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

/**
 * نواری از چند شاخصِ خلاصه در یک کارتِ واحد با جداکننده، بالای جدول یا
 * داشبورد. هر شاخص: آیکونِ گرد، برچسب، مقدارِ درشت و یک خط توضیح.
 * StatTile برای کاشیِ مستقل است؛ StatStrip وقتی ۳ تا ۴ عددِ هم‌ارز کنارِ هم
 * یک «خلاصه» می‌سازند، نه چهار کارتِ جدا.
 */

type StatStripTone = "default" | "success" | "warning" | "destructive" | "primary"

type StatStripItem = {
  label: string
  /** مقدارِ آماده‌نمایش (رقمِ فارسی را خودتان بدهید). */
  value: React.ReactNode
  /** خطِ توضیحِ کوچک زیرِ مقدار. */
  hint?: React.ReactNode
  /** آیکونِ دایره‌ای (دکوراتیو؛ aria-hidden می‌شود). */
  icon?: React.ReactNode
  tone?: StatStripTone
}

const TONE: Record<StatStripTone, string> = {
  default: "text-muted-foreground",
  primary: "text-primary",
  success: "text-success-subtle-foreground",
  warning: "text-warning-subtle-foreground",
  destructive: "text-destructive-subtle-foreground",
}

type StatStripProps = {
  items: StatStripItem[]
  /** وقتی true است مقدارها اسکلت می‌شوند. */
  loading?: boolean
  "aria-label": string
  className?: string
}

function StatStrip({ items, loading, className, "aria-label": ariaLabel }: StatStripProps) {
  return (
    <section aria-label={ariaLabel} data-slot="stat-strip" className={cn("@container", className)}>
      <ul
        className={cn(
          // جداکننده با gap-px روی زمینهٔ border؛ عرضِ ستون‌ها از خودِ کانتینر می‌آید، نه صفحه.
          "grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-card",
          items.length >= 4 ? "@md:grid-cols-2 @4xl:grid-cols-4" : items.length === 3 ? "@2xl:grid-cols-3" : "@md:grid-cols-2",
        )}
      >
        {items.map((item) => (
          <li key={item.label} className="flex min-w-0 items-center gap-3 bg-card p-5">
            {item.icon ? (
              <span
                aria-hidden
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full bg-muted [&>svg]:size-5",
                  TONE[item.tone ?? "default"],
                )}
              >
                {item.icon}
              </span>
            ) : null}
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm text-muted-foreground">{item.label}</span>
              {loading ? (
                <Skeleton className="h-7 w-20" />
              ) : (
                <span className="text-xl font-semibold tabular-nums @md:text-2xl"><bdi>{item.value}</bdi></span>
              )}
              <span className="text-xs text-muted-foreground">{loading ? " " : item.hint}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export { StatStrip, type StatStripItem, type StatStripProps, type StatStripTone }
