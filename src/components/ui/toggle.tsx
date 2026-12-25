"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { autoControlHeight, autoControlText } from "@/components/ui/control-size"
import { Slot } from "@/lib/primitives/slot"
import { useControllableState } from "@/lib/primitives/use-controllable-state"
import {
  pressInteraction,
  type PressInteraction,
} from "@/lib/primitives/interaction"

// --muted و --accent دقیقاً یک رنگ‌اند (globals.css)، پس هاور و روشن هیچ‌وقت
// نباید هر دو bg-accent تمام‌رنگ باشند وگرنه از هم قابل‌تشخیص نیستند. هاور
// نیم‌رنگ می‌ماند و data-[state=on]:hover رنگ کامل را (با specificity
// بالاتر) نگه می‌دارد تا آیتمِ روشن زیر ماوس هم واضح روشن بماند.
//
// در تم تیره --border/--input هم دقیقاً همان --accent هستند؛ یعنی اگر حاشیهٔ
// variant=outline از border-input می‌آمد، هر جفت‌همسایهٔ روشن/خاموش در
// ToggleGroup می‌توانست خط جداکننده‌اش با پس‌زمینهٔ accent یکی شود و دو
// دکمه بدون مرز به‌هم بچسبند. به‌جایش از foreground/40 استفاده می‌کنیم — دقیقاً
// همان الگویی که Button برای border در variant=outline دارد — چون foreground
// در هر دو تم با accent فاصلهٔ رنگی تضمین‌شده دارد.
const toggleVariants = cva(
  `inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,scale] outline-none motion-reduce:transition-none ${pressInteraction} hover:bg-accent hover:text-accent-foreground focus-visible:border-foreground focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-foreground focus-visible:ring-0 focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--color-foreground)_12%,var(--color-background))] disabled:pointer-events-none disabled:cursor-not-allowed disabled:text-placeholder disabled:shadow-none aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-invalid:focus-visible:outline-destructive aria-invalid:focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--color-destructive)_12%,var(--color-background))] data-[state=on]:bg-accent data-[state=on]:text-accent-foreground data-[state=on]:hover:bg-accent data-[state=on]:hover:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
  {
    variants: {
      variant: {
        // bg-background نه bg-transparent: توپُر و مات، تا نقطه‌های تزئینیِ
        // پس‌زمینهٔ صفحه از پشتش دیده نشوند — طبق [[component-transparency-hover-rules]].
        default: "bg-background",
        outline: "border border-foreground/40 bg-background shadow-control",
        // segmented: قرصِ انتخاب روی ریلِ muted (همان ظاهرِ Tabs)، برای سوییچِ
        // دو تا چهار گزینه‌ای. پس‌زمینهٔ گزینهٔ خاموش هم‌رنگِ ریل است، نه شفاف. در
        // تاریک قرص روشن‌تر از ریل می‌شود (مثلِ Tabs)، نه background که از ریل تیره‌تر است.
        segmented:
          "bg-muted text-muted-foreground hover:bg-muted hover:text-foreground data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-control data-[state=on]:hover:bg-background data-[state=on]:hover:text-foreground dark:data-[state=on]:bg-[color-mix(in_oklab,var(--color-foreground)_14%,var(--color-muted))] dark:data-[state=on]:hover:bg-[color-mix(in_oklab,var(--color-foreground)_14%,var(--color-muted))]",
      },
      size: {
        default: "h-9 min-w-9 px-2",
        sm: "h-8 min-w-8 px-1.5",
        lg: "h-10 min-w-10 px-2.5",
        xl: "h-12 min-w-12 px-3 text-base",
        // بدون prop اندازه، از نزدیک‌ترین ControlSizeProvider پیروی می‌کند و
        // اگر نباشد دقیقاً همان default است.
        auto: [
          autoControlHeight,
          autoControlText,
          "min-w-[var(--control-h,calc(var(--spacing)*9))] px-[calc(var(--control-field-px,calc(var(--spacing)*3))-var(--spacing))]",
        ],
        // برای ضامنِ فقط‌آیکونی: مربع کامل، بدون پدینگ افقی اضافه — هم‌راستا
        // با اندازه‌های icon/icon-sm/icon-lg در Button.
        icon: "size-9 p-0",
        "icon-sm": "size-8 p-0",
        "icon-lg": "size-10 p-0",
        "icon-xl": "size-12 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "auto",
    },
  }
)

function Toggle({
  className,
  variant,
  size,
  pressed,
  defaultPressed = false,
  onPressedChange,
  onClick,
  disabled,
  asChild = false,
  interaction = "none",
  ...props
}: Omit<React.ComponentProps<"button">, "onChange"> &
  VariantProps<typeof toggleVariants> & {
    pressed?: boolean
    defaultPressed?: boolean
    onPressedChange?: (pressed: boolean) => void
    asChild?: boolean
    /** واکنش به فشردن؛ press دکمه را هنگام فشردن کمی کوچک می‌کند. */
    interaction?: PressInteraction
  }) {
  const [state, setState] = useControllableState<boolean>({
    value: pressed,
    defaultValue: defaultPressed,
    onChange: onPressedChange,
  })
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      type="button"
      data-slot="toggle"
      data-state={state ? "on" : "off"}
      data-interaction={disabled ? undefined : interaction}
      aria-pressed={state}
      disabled={disabled}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event)
        if (event.defaultPrevented || disabled) return
        setState(!state)
      }}
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
