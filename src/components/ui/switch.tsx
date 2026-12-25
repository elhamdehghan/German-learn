"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { useControllableState } from "@/lib/primitives/use-controllable-state"
import {
  interactionEase,
  type SwitchInteraction,
} from "@/lib/primitives/interaction"
import { CheckIcon } from "@/components/icons"

/**
 * هندسهٔ کلید با چند متغیر CSS ساخته شده تا اینتراکشن‌ها فقط همین متغیرها
 * را عوض کنند و حساب جابه‌جایی دسته یک جا بماند:
 *
 * --sw-w        پهنای ریل
 * --sw-thumb    قطر دسته
 * --sw-stretch  کش‌آمدن دسته هنگام فشردن (stretch و morph)
 * --sw-nudge    جلو رفتن کوچک دسته روی هاور (peek)
 * --sw-dir      ۱ در چپ‌به‌راست، ۱- در راست‌به‌چپ
 *
 * جای دسته (--sw-pos) در حالت روشن «پهنای ریل منهای دو پیکسل حاشیه منهای
 * دسته» است؛ کش‌آمدن از همین کم می‌شود تا لبهٔ دسته به ته ریل بچسبد و
 * بیرون نزند.
 */
const switchVariants = cva(
  [
    "group/switch peer relative isolate inline-flex h-[calc(var(--sw-thumb)+2px)] w-[var(--sw-w)] shrink-0 cursor-pointer items-center overflow-hidden rounded-full border border-transparent shadow-control transition-[background-color,border-color,box-shadow] outline-none",
    "[--sw-dir:1] rtl:[--sw-dir:-1]",
    "data-[state=unchecked]:[--sw-pos:var(--sw-nudge,0px)]",
    "data-[state=checked]:[--sw-pos:calc(var(--sw-w)_-_2px_-_var(--sw-thumb)_-_var(--sw-stretch,0px)_-_var(--sw-nudge,0px))]",
    "focus-visible:border-foreground focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-foreground focus-visible:ring-0 focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--color-foreground)_12%,var(--color-background))]",
    "disabled:cursor-not-allowed disabled:shadow-none disabled:data-[state=checked]:bg-placeholder disabled:data-[state=unchecked]:bg-border",
    "data-[readonly=true]:cursor-default",
    "data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
    "aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-invalid:focus-visible:outline-destructive aria-invalid:focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--color-destructive)_12%,var(--color-background))] dark:aria-invalid:ring-destructive/40",
    "aria-invalid:data-[state=checked]:bg-destructive",
    // اینتراکشن‌ها؛ data-interaction فقط روی کلیدِ قابل‌تغییر گذاشته می‌شود،
    // پس disabled و readOnly هیچ‌کدام از این واکنش‌ها را نشان نمی‌دهند.
    "data-[interaction=stretch]:active:[--sw-stretch:calc(var(--sw-thumb)*0.35)]",
    "data-[interaction=morph]:active:[--sw-stretch:calc(var(--sw-thumb)*0.35)]",
    "data-[interaction=peek]:hover:[--sw-nudge:3px] data-[interaction=peek]:focus-visible:[--sw-nudge:3px]",
  ],
  {
    variants: {
      size: {
        sm: "[--sw-thumb:0.75rem] [--sw-w:1.5rem] data-[labels=true]:[--sw-w:2.75rem]",
        md: "[--sw-thumb:1rem] [--sw-w:2rem] data-[labels=true]:[--sw-w:3.25rem]",
        lg: "[--sw-thumb:1.25rem] [--sw-w:2.5rem] data-[labels=true]:[--sw-w:3.75rem]",
      },
    },
    defaultVariants: {
      size: "lg",
    },
  }
)

const thumbVariants = cva([
  "pointer-events-none relative z-10 flex h-[var(--sw-thumb)] w-[calc(var(--sw-thumb)_+_var(--sw-stretch,0px))] shrink-0 items-center justify-center rounded-full bg-background",
  "translate-x-[calc(var(--sw-pos)*var(--sw-dir))]",
  `transition-[translate,width,background-color] duration-200 ${interactionEase} motion-reduce:transition-none`,
  "dark:data-[state=unchecked]:bg-foreground dark:data-[state=checked]:bg-primary-foreground",
])

const thumbIconSize: Record<"sm" | "md" | "lg", string> = {
  sm: "size-2",
  md: "size-2.5",
  lg: "size-3",
}

type SwitchLabels = { on: React.ReactNode; off: React.ReactNode }

type SwitchProps = Omit<
  React.ComponentProps<"button">,
  "checked" | "defaultChecked" | "onChange"
> &
  VariantProps<typeof switchVariants> & {
    checked?: boolean
    defaultChecked?: boolean
    onCheckedChange?: (checked: boolean) => void
    required?: boolean
    /** جلوی تغییر وضعیت را می‌گیرد ولی برخلاف disabled، فوکوس‌پذیر و در چرخهٔ Tab باقی می‌ماند. */
    readOnly?: boolean
    /** وضعیت نامعتبر برای فرم‌ها؛ حاشیه و در حالت روشن، رنگ کلید را قرمز می‌کند. */
    invalid?: boolean
    /** آیکون تیک را داخل دستهٔ کلید در حالت روشن نشان می‌دهد؛ برای وضوح بیشتر وضعیت. با interaction="morph" نادیده گرفته می‌شود. */
    icon?: boolean
    /** واکنش کلید به فشردن و هاور؛ فهرست کامل در صفحهٔ «اینتراکشن‌ها». */
    interaction?: SwitchInteraction
    /** متن وضعیت داخل ریل؛ true یعنی «روشن» و «خاموش». ریل برای جا دادن متن پهن‌تر می‌شود. */
    labels?: boolean | SwitchLabels
  }

const defaultLabels: SwitchLabels = { on: "روشن", off: "خاموش" }

function ArrowGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M2 6h8M7 3l3 3-3 3" />
    </svg>
  )
}

function Switch({
  className,
  size = "lg",
  checked,
  defaultChecked = false,
  onCheckedChange,
  onClick,
  disabled,
  required,
  readOnly = false,
  invalid,
  icon = false,
  interaction = "slide",
  labels,
  ...props
}: SwitchProps) {
  const [state, setState] = useControllableState<boolean>({
    value: checked,
    defaultValue: defaultChecked,
    onChange: onCheckedChange,
  })

  const dataState = state ? "checked" : "unchecked"
  const interactive = !disabled && !readOnly
  const labelText = labels === true ? defaultLabels : labels || undefined

  return (
    <button
      type="button"
      role="switch"
      data-slot="switch"
      data-state={dataState}
      data-readonly={readOnly ? "true" : undefined}
      data-interaction={interactive ? interaction : undefined}
      data-labels={labelText ? "true" : undefined}
      aria-checked={state}
      aria-required={required || undefined}
      aria-invalid={invalid || undefined}
      aria-readonly={readOnly || undefined}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || disabled || readOnly) return
        setState(!state)
      }}
      className={cn(switchVariants({ size }), className)}
      {...props}
    >
      {interaction === "peek" && interactive && (
        // باریکهٔ رنگِ حالت بعدی: هم‌اندازه و هم‌جای دسته، زیر آن پنهان است
        // و فقط وقتی دسته روی هاور جلو می‌رود، لبه‌اش پیدا می‌شود.
        <span
          aria-hidden
          data-slot="switch-peek"
          className={cn(
            "invisible absolute inset-y-0 size-[var(--sw-thumb)] rounded-full",
            "group-hover/switch:visible group-focus-visible/switch:visible",
            state ? "end-0 bg-input" : "start-0 bg-primary",
            !state && invalid && "bg-destructive"
          )}
        />
      )}

      {labelText && (
        <>
          <span
            aria-hidden
            data-slot="switch-label"
            className={cn(
              "pointer-events-none absolute inset-y-0 start-0 flex w-[calc(var(--sw-w)_-_var(--sw-thumb)_-_2px)] items-center justify-center text-[0.625rem] leading-none font-medium text-primary-foreground",
              `transition-[translate] duration-200 ${interactionEase} motion-reduce:transition-none`,
              !state && "-translate-x-[calc(100%*var(--sw-dir))]"
            )}
          >
            {labelText.on}
          </span>
          <span
            aria-hidden
            data-slot="switch-label"
            className={cn(
              "pointer-events-none absolute inset-y-0 end-0 flex w-[calc(var(--sw-w)_-_var(--sw-thumb)_-_2px)] items-center justify-center text-[0.625rem] leading-none font-medium text-muted-foreground",
              `transition-[translate] duration-200 ${interactionEase} motion-reduce:transition-none`,
              state && "translate-x-[calc(100%*var(--sw-dir))]"
            )}
          >
            {labelText.off}
          </span>
        </>
      )}

      {interaction === "hint" && interactive && !labelText && (
        // فلش روی نیمهٔ خالی ریل، رو به جایی که دسته می‌رود. در راست‌به‌چپ
        // مقصدِ خاموش‌به‌روشن سمت چپ است، پس جهت با --sw-dir برمی‌گردد.
        <span
          aria-hidden
          data-slot="switch-hint"
          className={cn(
            "pointer-events-none absolute top-1/2 flex size-[calc(var(--sw-thumb)*0.6)] -translate-y-1/2 items-center justify-center",
            `scale-0 transition-[scale] duration-200 ${interactionEase} motion-reduce:transition-none`,
            "group-hover/switch:scale-100 group-focus-visible/switch:scale-100",
            state
              ? "start-[calc(var(--sw-thumb)*0.3)] text-primary-foreground ltr:rotate-180"
              : "end-[calc(var(--sw-thumb)*0.3)] text-muted-foreground rtl:rotate-180"
          )}
        >
          <ArrowGlyph className="size-full" />
        </span>
      )}

      <span
        data-slot="switch-thumb"
        data-state={dataState}
        className={cn(thumbVariants())}
      >
        {interaction === "morph" ? (
          // ○ برای خاموش و | برای روشن (نمادهای قدیمی کلید برق). هنگام
          // فشردن، هر دو به یک قرص افقی تبدیل می‌شوند و بعد شکل حالت جدید
          // را می‌گیرند.
          <span
            aria-hidden
            data-slot="switch-glyph"
            className={cn(
              `block rounded-full transition-[width,height,border-width,background-color,border-color] duration-200 ${interactionEase} motion-reduce:transition-none`,
              state
                ? "h-[45%] w-[2px] border-0 bg-primary"
                : "size-[42%] border-[1.5px] border-muted-foreground bg-background dark:bg-foreground",
              state && invalid && "bg-destructive",
              interactive &&
                "group-active/switch:h-[30%] group-active/switch:w-[45%] group-active/switch:border-0 group-active/switch:bg-muted-foreground",
              interactive && state && "group-active/switch:bg-primary"
            )}
          />
        ) : (
          icon &&
          state && (
            <CheckIcon
              className={cn(
                thumbIconSize[size ?? "lg"],
                "text-primary",
                invalid && "text-destructive"
              )}
            />
          )
        )}
      </span>
    </button>
  )
}

export {
  Switch,
  switchVariants,
  type SwitchProps,
  type SwitchInteraction,
  type SwitchLabels,
}
