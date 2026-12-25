"use client"

import * as React from "react"
import { type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { toggleVariants } from "@/components/ui/toggle"
import { useControllableState } from "@/lib/primitives/use-controllable-state"
import { type PressInteraction } from "@/lib/primitives/interaction"

type ToggleGroupContextValue = VariantProps<typeof toggleVariants> & {
  isSelected: (value: string) => boolean
  toggle: (value: string) => void
  disabled?: boolean
  orientation: "horizontal" | "vertical"
  separated: boolean
  fullWidth: boolean
  rovingFocus: boolean
  loop: boolean
  dir?: "rtl" | "ltr"
  activeValue: string | null
  setActiveValue: (value: string) => void
  interaction: PressInteraction
}

// حالت ظاهری روی گروه تنظیم می‌شود و از همین‌جا به آیتم‌ها می‌رسد، تا کاربر
// مجبور نباشد variant و size را روی تک‌تک آیتم‌ها تکرار کند.
const ToggleGroupContext = React.createContext<ToggleGroupContextValue>({
  size: undefined,
  variant: "default",
  isSelected: () => false,
  toggle: () => {},
  orientation: "horizontal",
  separated: false,
  fullWidth: false,
  rovingFocus: true,
  loop: true,
  activeValue: null,
  setActiveValue: () => {},
  interaction: "none",
})

type SingleProps = {
  type: "single"
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
}
type MultipleProps = {
  type: "multiple"
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
}

function ToggleGroup({
  className,
  variant,
  size,
  children,
  type,
  value,
  defaultValue,
  onValueChange,
  disabled,
  /** جلوی خالی‌شدنِ کامل انتخاب را می‌گیرد؛ برای گزینه‌هایی که همیشه باید یک مقدار داشته باشند (مثل هم‌ترازی متن). */
  disallowEmptySelection = false,
  /** چیدمان دکمه‌ها؛ vertical برای نوار ابزار عمودی یا فهرست گزینه‌های بلند. */
  orientation = "horizontal",
  /** به‌جای دکمه‌های به‌هم‌چسبیده (حالت پیش‌فرض)، هر دکمه گوشهٔ گرد و فاصلهٔ خودش را دارد. */
  separated = false,
  /** دکمه‌ها به‌اندازهٔ مساوی فضای موجود را پر می‌کنند؛ در حالت vertical یعنی ارتفاع کامل. */
  fullWidth = false,
  /** ناوبری با کلیدهای جهت‌دار به‌جای Tab روی تک‌تک دکمه‌ها؛ الگوی toolbar در WAI-ARIA. */
  rovingFocus = true,
  /** رسیدن به انتهای گروه با کلید جهت‌دار دوباره به ابتدا برمی‌گردد. */
  loop = true,
  /** جهت ناوبری کلیدها؛ اگر ندهید از نزدیک‌ترین dir در DOM خوانده می‌شود. */
  dir,
  /** واکنش همهٔ دکمه‌های گروه به فشردن؛ press هنگام فشردن کمی کوچکشان می‌کند. */
  interaction = "none",
  ...props
}: Omit<React.ComponentProps<"div">, "onChange" | "defaultValue" | "dir"> &
  VariantProps<typeof toggleVariants> &
  (SingleProps | MultipleProps) & {
    disabled?: boolean
    disallowEmptySelection?: boolean
    orientation?: "horizontal" | "vertical"
    separated?: boolean
    fullWidth?: boolean
    rovingFocus?: boolean
    loop?: boolean
    dir?: "rtl" | "ltr"
    interaction?: PressInteraction
  }) {
  const isMultiple = type === "multiple"
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [activeValue, setActiveValue] = React.useState<string | null>(null)

  const [singleValue, setSingleValue] = useControllableState<
    string | undefined
  >({
    value: !isMultiple ? (value as string | undefined) : undefined,
    defaultValue: !isMultiple ? (defaultValue as string | undefined) : undefined,
    onChange: !isMultiple
      ? (onValueChange as (v: string | undefined) => void)
      : undefined,
  })

  const [multipleValue, setMultipleValue] = useControllableState<string[]>({
    value: isMultiple ? (value as string[]) : undefined,
    defaultValue: isMultiple ? ((defaultValue as string[]) ?? []) : [],
    onChange: isMultiple ? (onValueChange as (v: string[]) => void) : undefined,
  })

  // تا وقتی کاربر تعامل نکرده، آیتمِ روی‌فوکوس‌رونده معلوم نیست؛ اولین آیتمِ
  // فعالِ روشن (یا نبود آن، اولین آیتمِ فعال) پیش‌فرض می‌شود تا Tab یک‌بار وارد
  // گروه شود، نه یک‌بار به‌ازای هر دکمه.
  React.useEffect(() => {
    if (!rovingFocus || activeValue !== null) return
    const el = containerRef.current
    if (!el) return
    const target =
      el.querySelector<HTMLElement>(
        '[data-value][aria-pressed][data-state="on"]:not(:disabled)'
      ) ??
      el.querySelector<HTMLElement>(
        '[data-value][aria-pressed]:not(:disabled)'
      )
    if (target?.dataset.value) setActiveValue(target.dataset.value)
  }, [rovingFocus, activeValue])

  const context = React.useMemo<ToggleGroupContextValue>(() => {
    const isSelected = isMultiple
      ? (v: string) => multipleValue.includes(v)
      : (v: string) => singleValue === v

    const toggle = isMultiple
      ? (v: string) => {
          const selected = multipleValue.includes(v)
          if (selected) {
            if (disallowEmptySelection && multipleValue.length === 1) return
            setMultipleValue(multipleValue.filter((item) => item !== v))
            return
          }
          setMultipleValue([...multipleValue, v])
        }
      : (v: string) => {
          if (singleValue === v) {
            if (!disallowEmptySelection) setSingleValue(undefined)
            return
          }
          setSingleValue(v)
        }

    return {
      variant,
      size,
      disabled,
      orientation,
      separated,
      fullWidth,
      rovingFocus,
      loop,
      dir,
      activeValue,
      setActiveValue,
      isSelected,
      toggle,
      interaction,
    }
  }, [
    interaction,
    isMultiple,
    multipleValue,
    singleValue,
    variant,
    size,
    disabled,
    orientation,
    separated,
    fullWidth,
    rovingFocus,
    loop,
    dir,
    activeValue,
    disallowEmptySelection,
    setMultipleValue,
    setSingleValue,
  ])

  return (
    <div
      ref={containerRef}
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      data-orientation={orientation}
      role="toolbar"
      aria-orientation={orientation}
      aria-disabled={disabled || undefined}
      className={cn(
        "group/toggle-group flex items-center",
        orientation === "vertical" ? "flex-col" : "flex-row",
        variant === "segmented"
          ? "gap-1 rounded-full bg-muted p-1"
          : separated
            ? "gap-1"
            : "rounded-md data-[variant=outline]:shadow-control",
        fullWidth
          ? orientation === "vertical"
            ? "h-full"
            : "w-full"
          : "w-fit",
        className
      )}
      {...props}
    >
      <ToggleGroupContext.Provider value={context}>
        {children}
      </ToggleGroupContext.Provider>
    </div>
  )
}

/** آیتم‌های فعالِ نزدیک‌ترین toolbar، به ترتیب DOM. */
function getEnabledItems(from: HTMLElement): HTMLButtonElement[] {
  const group = from.closest('[role="toolbar"]')
  if (!group) return []
  return Array.from(
    group.querySelectorAll<HTMLButtonElement>(
      '[data-value][aria-pressed]:not(:disabled)'
    )
  )
}

function ToggleGroupItem({
  className,
  children,
  variant,
  size,
  value,
  onClick,
  onFocus,
  onKeyDown,
  disabled,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof toggleVariants> & { value: string }) {
  const context = React.useContext(ToggleGroupContext)
  const pressed = context.isSelected(value)
  const isDisabled = disabled || context.disabled
  const isVertical = context.orientation === "vertical"
  const isTabbable =
    context.activeValue === null || context.activeValue === value

  return (
    <button
      type="button"
      data-slot="toggle-group-item"
      data-value={value}
      data-variant={context.variant || variant}
      data-size={context.size || size}
      data-state={pressed ? "on" : "off"}
      data-interaction={isDisabled ? undefined : context.interaction}
      aria-pressed={pressed}
      disabled={isDisabled}
      tabIndex={
        context.rovingFocus ? (isDisabled ? -1 : isTabbable ? 0 : -1) : undefined
      }
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || isDisabled) return
        context.toggle(value)
        context.setActiveValue(value)
      }}
      onFocus={(event) => {
        onFocus?.(event)
        if (isDisabled) return
        context.setActiveValue(value)
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || isDisabled || !context.rovingFocus) return

        const isRtl = context.dir
          ? context.dir === "rtl"
          : event.currentTarget.closest('[dir="rtl"]') !== null
        const forwardKeys = isVertical
          ? ["ArrowDown"]
          : isRtl
            ? ["ArrowLeft"]
            : ["ArrowRight"]
        const backwardKeys = isVertical
          ? ["ArrowUp"]
          : isRtl
            ? ["ArrowRight"]
            : ["ArrowLeft"]

        const isForward = forwardKeys.includes(event.key)
        const isBackward = backwardKeys.includes(event.key)
        const isHome = event.key === "Home"
        const isEnd = event.key === "End"
        if (!isForward && !isBackward && !isHome && !isEnd) return
        event.preventDefault()

        const items = getEnabledItems(event.currentTarget)
        const index = items.indexOf(event.currentTarget)
        if (index === -1 || items.length === 0) return

        let nextIndex: number
        if (isHome) nextIndex = 0
        else if (isEnd) nextIndex = items.length - 1
        else {
          const delta = isForward ? 1 : -1
          const raw = index + delta
          nextIndex = context.loop
            ? (raw + items.length) % items.length
            : Math.min(Math.max(raw, 0), items.length - 1)
        }

        const next = items[nextIndex]
        next.focus()
        if (next.dataset.value) context.setActiveValue(next.dataset.value)
      }}
      className={cn(
        toggleVariants({
          variant: context.variant || variant,
          size: context.size || size,
        }),
        (context.variant || variant) === "segmented"
          ? cn(
              // ارتفاعِ کل (ریل + p-1) برابرِ ارتفاعِ کنترل‌های هم‌ردیف می‌ماند.
              "rounded-full px-4 h-[calc(var(--control-h,calc(var(--spacing)*9))-var(--spacing)*2)]",
              context.fullWidth && "min-w-0 flex-1"
            )
          : context.separated
          ? cn("rounded-md", context.fullWidth && "min-w-0 flex-1")
          : cn(
              "shrink-0 rounded-none shadow-none focus:z-10 focus-visible:z-10",
              // هم‌عرضی فقط با fullWidth؛ در گروهِ w-fit، flex-1 با پایهٔ صفر
              // عرض را مساوی تقسیم می‌کند و برچسبِ بلندتر بریده می‌شود.
              context.fullWidth && "min-w-0 flex-1",
              // گِرد شدن گوشه‌ها و ادغام حاشیه‌ها منطقی است، نه چپ/راست؛ پس با
              // چرخش جهت صفحه، اولین و آخرین دکمه جای درست خودشان را می‌گیرند.
              isVertical
                ? "first:rounded-t-md last:rounded-b-md data-[variant=outline]:border-t-0 data-[variant=outline]:first:border-t"
                : "first:rounded-s-md last:rounded-e-md data-[variant=outline]:border-s-0 data-[variant=outline]:first:border-s"
            ),
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export { ToggleGroup, ToggleGroupItem }
