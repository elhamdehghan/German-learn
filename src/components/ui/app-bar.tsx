import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * نوار بالای صفحه: یک ردیف با سه ناحیه — ابتدا (دکمهٔ برگشت/منو یا لوگو)،
 * عنوان (وسط یا شروع)، و انتها (کنش‌ها). خودِ AppBar فقط چیدمان و
 * sticky/border را می‌دهد؛ هر Button/آیکونِ موجود دیگ مستقیم داخلش می‌رود —
 * دقیقاً همان الگویی که Toolbar برای دکمه‌های هم‌ردیف دارد.
 */
const appBarVariants = {
  bordered: "border-b border-border",
  elevated: "shadow-panel",
  transparent: "",
} as const

type AppBarVariant = keyof typeof appBarVariants

type AppBarProps = React.ComponentProps<"header"> & {
  /** ظاهر لبهٔ پایین: bordered (پیش‌فرض) یک خط ظریف، elevated سایه، transparent هیچ‌کدام. */
  variant?: AppBarVariant
  /** به بالای ظرفِ اسکرول‌شونده (یا صفحه) بچسبد. */
  sticky?: boolean
}

function AppBar({
  className,
  variant = "bordered",
  sticky = false,
  ...props
}: AppBarProps) {
  return (
    <header
      data-slot="app-bar"
      data-variant={variant}
      className={cn(
        "z-10 flex h-14 w-full shrink-0 items-center gap-2 bg-background px-4",
        appBarVariants[variant],
        sticky && "sticky top-0",
        className
      )}
      {...props}
    />
  )
}

/**
 * ناحیهٔ ابتدا: دکمهٔ برگشت/منو یا لوگو. عرضش به‌اندازهٔ محتواست تا عنوانِ
 * وسط‌چین واقعاً وسطِ نوار بماند، نه وسطِ فضای باقی‌مانده.
 */
function AppBarLeading({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="app-bar-leading"
      className={cn("flex shrink-0 items-center gap-1", className)}
      {...props}
    />
  )
}

/**
 * عنوان: پیش‌فرض flex-1 با truncate، پس هرچقدر ابتدا/انتها جا بگیرند
 * عنوان خودش را جمع می‌کند، نه اینکه کنش‌ها را بیرون بزند. برای عنوانِ
 * واقعاً وسط‌چینِ نوار (نه وسطِ فضای بینِ ابتدا/انتها)، centered را روشن
 * کنید — اینجا از absolute استفاده می‌شود تا عرضِ نامساویِ دو طرف تاثیری
 * روی وسط‌چینی نگذارد.
 */
function AppBarTitle({
  className,
  centered = false,
  subtitle,
  children,
  ...props
}: React.ComponentProps<"h1"> & {
  centered?: boolean
  /**
   * توضیحِ کوتاهِ زیرِ عنوان (مثلاً نامِ بخش یا وضعیت). با آن، عنوان و
   * زیرعنوان در یک ستون می‌نشینند و هر دو جداگانه truncate می‌شوند.
   */
  subtitle?: React.ReactNode
}) {
  const position = centered
    ? "absolute start-1/2 -translate-x-1/2 rtl:translate-x-1/2"
    : "flex-1"

  if (subtitle === undefined) {
    return (
      <h1
        data-slot="app-bar-title"
        className={cn(
          "min-w-0 truncate text-base font-semibold text-foreground",
          position,
          className
        )}
        {...props}
      >
        {children}
      </h1>
    )
  }

  return (
    <div
      data-slot="app-bar-heading"
      className={cn("flex min-w-0 flex-col", centered && "items-center text-center", position)}
    >
      <h1
        data-slot="app-bar-title"
        className={cn("min-w-0 truncate text-base leading-6 font-semibold text-foreground", className)}
        {...props}
      >
        {children}
      </h1>
      <p data-slot="app-bar-subtitle" className="min-w-0 truncate text-xs leading-5 text-muted-foreground">
        {subtitle}
      </p>
    </div>
  )
}

/** ناحیهٔ انتها: کنش‌ها (آیکون/دکمه). شروط عرض مثل Leading. */
function AppBarActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="app-bar-actions"
      className={cn("me-0 ms-auto flex shrink-0 items-center gap-1", className)}
      {...props}
    />
  )
}

export {
  AppBar,
  AppBarLeading,
  AppBarTitle,
  AppBarActions,
  type AppBarProps,
  type AppBarVariant,
}
