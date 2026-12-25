"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useControllableState } from "@/lib/primitives/use-controllable-state"

/**
 * نوار ناوبری پایینِ صفحه در چیدمانِ موبایل: یک ردیفِ ثابت (fixed) با
 * ۳ تا ۵ مقصد، هرکدام آیکون روی متن. برخلاف Tabs که محتوای همان صفحه را
 * عوض می‌کند، اینجا هر آیتم معمولاً یک Link به مسیر دیگر است؛ برای همین
 * value/onValueChange کنترل‌شونده است (نه state داخلیِ محتوا) — چیزی که
 * مسیر فعلی را نشان می‌دهد باید از بیرون (route) بیاید.
 */
type BottomNavigationIndicator = "none" | "pill"
type BottomNavigationSize = "default" | "lg"

type BottomNavigationContextValue = {
  value: string
  setValue: (value: string) => void
  indicator: BottomNavigationIndicator
  size: BottomNavigationSize
}

const BottomNavigationContext =
  React.createContext<BottomNavigationContextValue | null>(null)

type BottomNavigationProps = Omit<React.ComponentProps<"nav">, "onChange"> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** به پایینِ صفحه بچسبد (position: fixed) با safe-area پایین برای گوشیِ notch‌دار. */
  fixed?: boolean
  /**
   * نشانِ آیتمِ فعال: none فقط رنگ (پیش‌فرض)، pill قرصِ ۵۶×۳۲ پشتِ آیکون.
   * رنگِ قرص از --bottom-nav-indicator می‌آید.
   */
  indicator?: BottomNavigationIndicator
  /** lg: آیکون ۲۴ و برچسب ۱۲ به‌جای ۲۰ و ۱۱. */
  size?: BottomNavigationSize
}

/**
 * رنگ‌ها متغیرِ CSS‌اند تا برند بدون انتخاب‌گرِ عمیق عوضشان کند:
 *   --bottom-nav-active     رنگِ آیتمِ فعال (پیش‌فرض --primary)
 *   --bottom-nav-inactive   رنگِ بقیه (پیش‌فرض --muted-foreground)
 *   --bottom-nav-indicator  پس‌زمینهٔ قرص (پیش‌فرض --primary-subtle)
 */
const COLOR_VARS =
  "[--bottom-nav-active:var(--primary)] [--bottom-nav-inactive:var(--muted-foreground)] [--bottom-nav-indicator:var(--primary-subtle)]"

function BottomNavigation({
  className,
  value,
  defaultValue,
  onValueChange,
  fixed = true,
  indicator = "none",
  size = "default",
  ...props
}: BottomNavigationProps) {
  const [current, setCurrent] = useControllableState<string | undefined>({
    value,
    defaultValue,
    onChange: onValueChange as (value: string | undefined) => void,
  })

  const context = React.useMemo<BottomNavigationContextValue>(
    () => ({ value: current ?? "", setValue: (v) => setCurrent(v), indicator, size }),
    [current, setCurrent, indicator, size]
  )

  return (
    <BottomNavigationContext.Provider value={context}>
      <nav
        data-slot="bottom-navigation"
        className={cn(
          "inset-x-0 bottom-0 z-10 flex min-h-16 w-full items-stretch border-t border-border bg-background",
          COLOR_VARS,
          fixed && "fixed",
          className
        )}
        style={fixed ? { paddingBottom: "env(safe-area-inset-bottom)" } : undefined}
        {...props}
      />
    </BottomNavigationContext.Provider>
  )
}

type BottomNavigationItemProps = Omit<React.ComponentProps<"button">, "value"> & {
  value: string
  icon: React.ReactNode
  /** آیکونِ حالتِ فعال؛ نبودش یعنی همان icon با رنگِ فعال نمایش داده شود. */
  activeIcon?: React.ReactNode
  label: React.ReactNode
  /** نشانِ عددی/نقطه‌ای روی آیکون (برای اعلان نخوانده و مانند آن). */
  badge?: React.ReactNode
}

function BottomNavigationItem({
  className,
  value,
  icon,
  activeIcon,
  label,
  badge,
  onClick,
  ...props
}: BottomNavigationItemProps) {
  const context = React.useContext(BottomNavigationContext)
  const active = context?.value === value

  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      data-slot="bottom-navigation-item"
      data-state={active ? "active" : "inactive"}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        context?.setValue(value)
      }}
      className={cn(
        "flex flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 py-1.5 text-(--bottom-nav-inactive) outline-none transition-colors",
        "hover:text-foreground focus-visible:text-foreground",
        "data-[state=active]:text-(--bottom-nav-active)",
        context?.indicator === "pill" && "gap-1",
        className
      )}
      {...props}
    >
      <span
        data-slot="bottom-navigation-icon"
        className={cn(
          "relative flex items-center justify-center",
          context?.size === "lg" ? "[&_svg]:size-6" : "[&_svg]:size-5",
          context?.indicator === "pill"
            ? cn("h-8 w-14 rounded-full transition-colors", active && "bg-(--bottom-nav-indicator)")
            : "size-6"
        )}
      >
        {active ? (activeIcon ?? icon) : icon}
        {badge && (
          <span className="absolute -top-1 start-1/2 translate-x-1/2 rtl:-translate-x-1/2">
            {badge}
          </span>
        )}
      </span>
      <span
        data-slot="bottom-navigation-label"
        className={cn("font-medium", context?.size === "lg" ? "text-xs" : "text-2xs")}
      >
        {label}
      </span>
    </button>
  )
}

type BottomNavigationFabProps = Omit<React.ComponentProps<"button">, "value"> & {
  /** اگر بدهید، مثل بقیهٔ آیتم‌ها یک مقصدِ قابل‌فعال‌شدن می‌شود؛ نبودش یعنی فقط یک کنش (باز کردن مودال ساخت و مانند آن) بدون وضعیتِ فعال. */
  value?: string
  icon: React.ReactNode
  label?: React.ReactNode
}

/**
 * دکمهٔ گردِ برجسته وسطِ نوار — الگوی رایج «افزودن» در اپ‌های موبایل
 * (اینستاگرام، اپ‌های فروشگاهی). با translate به بالای نوار می‌زند تا از
 * بقیهٔ آیتم‌ها متمایز باشد؛ چون flex-1 نیست، اگر بین دو آیتم دیگر
 * بگذاریدش خودش را جمع می‌کند و بقیه فضای مساوی می‌گیرند.
 */
function BottomNavigationFab({
  className,
  value,
  icon,
  label,
  onClick,
  ...props
}: BottomNavigationFabProps) {
  const context = React.useContext(BottomNavigationContext)
  const active = value !== undefined && context?.value === value

  return (
    <span className="flex flex-1 flex-col items-center justify-end gap-0.5 pb-1">
      <button
        type="button"
        role={value !== undefined ? "tab" : undefined}
        aria-selected={value !== undefined ? active : undefined}
        data-slot="bottom-navigation-fab"
        data-state={value !== undefined ? (active ? "active" : "inactive") : undefined}
        onClick={(event) => {
          onClick?.(event)
          if (event.defaultPrevented || value === undefined) return
          context?.setValue(value)
        }}
        className={cn(
          "-mt-8 flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-panel outline-none transition-transform [&_svg]:size-6",
          "hover:brightness-95 focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-95 dark:hover:brightness-110",
          className
        )}
        {...props}
      >
        {icon}
      </button>
      {label && <span className="text-2xs font-medium text-muted-foreground">{label}</span>}
    </span>
  )
}

export {
  BottomNavigation,
  BottomNavigationItem,
  BottomNavigationFab,
  type BottomNavigationProps,
  type BottomNavigationIndicator,
  type BottomNavigationSize,
  type BottomNavigationItemProps,
  type BottomNavigationFabProps,
}
