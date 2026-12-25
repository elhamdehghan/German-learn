"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { useControllableState } from "@/lib/primitives/use-controllable-state"
import { usePresence } from "@/lib/primitives/use-presence"
import { ChevronDownIcon, MinusIcon, PlusIcon } from "@/components/icons"

/**
 * محور variant فقط ظاهر ریشه و آیتم‌ها را تعیین می‌کند
 * (light/shadow/bordered/splitted/soft)؛ رنگ و اندازه از توکن‌های موجود می‌آیند،
 * نه یک محور جدا.
 */
const accordionVariants = cva("", {
  variants: {
    variant: {
      light: "",
      shadow: "rounded-lg bg-card px-3 py-1 shadow-panel",
      bordered: "rounded-lg border bg-card px-3 py-1 shadow-card",
      splitted: "flex flex-col gap-2",
      // soft: بی‌خط و بی‌قاب؛ فقط آیتمِ باز زمینهٔ ملایم می‌گیرد تا پرسشِ فعال در فهرستِ بلند پیدا باشد.
      soft: "flex flex-col gap-1",
    },
  },
  defaultVariants: { variant: "light" },
})

type AccordionVariant = NonNullable<VariantProps<typeof accordionVariants>["variant"]>

type AccordionIndicator = "chevron" | "plus"

type AccordionConfig = {
  variant: AccordionVariant
  indicator: AccordionIndicator
  showDivider: boolean
  compact: boolean
  disabled: boolean
  hideIndicator: boolean
  disableAnimation: boolean
  keepContentMounted: boolean
}

const defaultConfig: AccordionConfig = {
  variant: "light",
  indicator: "chevron",
  showDivider: true,
  compact: false,
  disabled: false,
  hideIndicator: false,
  disableAnimation: false,
  keepContentMounted: false,
}

type AccordionContextValue = AccordionConfig & {
  isOpen: (value: string) => boolean
  toggle: (value: string) => void
}

const AccordionContext = React.createContext<AccordionContextValue>({
  ...defaultConfig,
  isOpen: () => false,
  toggle: () => {},
})

type AccordionItemContextValue = {
  value: string
  open: boolean
  disabled: boolean
  compact: boolean
  hideIndicator: boolean
  disableAnimation: boolean
  keepContentMounted: boolean
  contentId: string
  triggerId: string
}

const AccordionItemContext =
  React.createContext<AccordionItemContextValue | null>(null)

type SingleProps = {
  type: "single"
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  collapsible?: boolean
}
type MultipleProps = {
  type: "multiple"
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  /** فقط برای type="single" معنا دارد؛ اینجا نادیده گرفته می‌شود. */
  collapsible?: never
}

type AccordionOwnProps = {
  /** ظاهر کلی: light (بدون قاب)، shadow، bordered یا splitted (هر آیتم یک کارت جدا). */
  variant?: AccordionVariant
  /** نشانگرِ باز/بسته: chevron (فلش که می‌چرخد) یا plus (به‌علاوه در دایره که منها می‌شود). */
  indicator?: AccordionIndicator
  /** خط جداکننده بین آیتم‌ها؛ در splitted همیشه نادیده گرفته می‌شود. */
  showDivider?: boolean
  /** فاصله و اندازهٔ متن فشرده‌تر برای فهرست‌های بلند. */
  compact?: boolean
  /** کل آکاردئون را غیرفعال می‌کند؛ هر AccordionItem می‌تواند این را override کند. */
  disabled?: boolean
  /** فلش باز/بسته را مخفی می‌کند. */
  hideIndicator?: boolean
  /** انیمیشن باز/بسته‌شدن را حذف می‌کند؛ تغییر حالت آنی می‌شود. */
  disableAnimation?: boolean
  /** محتوای بسته را هم در DOM نگه می‌دارد (برای حفظ state فرم‌ها)؛ جای‌گزین جست‌وجوی مرورگر نیست. */
  keepContentMounted?: boolean
}

function Accordion({
  children,
  type,
  value,
  defaultValue,
  onValueChange,
  collapsible = false,
  variant = "light",
  indicator = "chevron",
  showDivider = true,
  compact = false,
  disabled = false,
  hideIndicator = false,
  disableAnimation = false,
  keepContentMounted = false,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> &
  (SingleProps | MultipleProps) &
  AccordionOwnProps) {
  const isMultiple = type === "multiple"

  const [singleValue, setSingleValue] = useControllableState<
    string | undefined
  >({
    value: !isMultiple ? (value as string | undefined) : undefined,
    defaultValue: !isMultiple
      ? (defaultValue as string | undefined)
      : undefined,
    onChange: !isMultiple
      ? (onValueChange as (v: string | undefined) => void)
      : undefined,
  })

  const [multipleValue, setMultipleValue] = useControllableState<string[]>({
    value: isMultiple ? (value as string[]) : undefined,
    defaultValue: isMultiple ? ((defaultValue as string[]) ?? []) : [],
    onChange: isMultiple ? (onValueChange as (v: string[]) => void) : undefined,
  })

  const context = React.useMemo<AccordionContextValue>(() => {
    const base = {
      variant,
      indicator,
      showDivider,
      compact,
      disabled,
      hideIndicator,
      disableAnimation,
      keepContentMounted,
    }
    if (isMultiple) {
      return {
        ...base,
        isOpen: (v) => multipleValue.includes(v),
        toggle: (v) =>
          setMultipleValue(
            multipleValue.includes(v)
              ? multipleValue.filter((item) => item !== v)
              : [...multipleValue, v]
          ),
      }
    }
    return {
      ...base,
      isOpen: (v) => singleValue === v,
      toggle: (v) => {
        if (singleValue === v) {
          if (collapsible) setSingleValue(undefined)
        } else {
          setSingleValue(v)
        }
      },
    }
  }, [
    isMultiple,
    multipleValue,
    singleValue,
    collapsible,
    setMultipleValue,
    setSingleValue,
    variant,
    indicator,
    showDivider,
    compact,
    disabled,
    hideIndicator,
    disableAnimation,
    keepContentMounted,
  ])

  return (
    <AccordionContext.Provider value={context}>
      <div
        data-slot="accordion"
        data-variant={variant}
        className={cn(accordionVariants({ variant }), className)}
        {...props}
      >
        {children}
      </div>
    </AccordionContext.Provider>
  )
}

type AccordionItemProps = React.ComponentProps<"div"> & {
  value: string
  /** فقط همین آیتم را غیرفعال می‌کند؛ نبود آن یعنی از disabled ریشه پیروی کند. */
  disabled?: boolean
  /** override فشرده‌بودن فقط برای همین آیتم. */
  compact?: boolean
  /** override مخفی‌بودن فلش فقط برای همین آیتم. */
  hideIndicator?: boolean
  /** override بی‌انیمیشن‌بودن فقط برای همین آیتم. */
  disableAnimation?: boolean
  /** override نگه‌داشتن محتوا در DOM فقط برای همین آیتم. */
  keepContentMounted?: boolean
}

function AccordionItem({
  className,
  value,
  disabled,
  compact,
  hideIndicator,
  disableAnimation,
  keepContentMounted,
  ...props
}: AccordionItemProps) {
  const accordion = React.useContext(AccordionContext)
  const open = accordion.isOpen(value)
  const baseId = React.useId()

  const resolvedDisabled = disabled ?? accordion.disabled
  const resolvedCompact = compact ?? accordion.compact
  const resolvedHideIndicator = hideIndicator ?? accordion.hideIndicator
  const resolvedDisableAnimation = disableAnimation ?? accordion.disableAnimation
  const resolvedKeepContentMounted =
    keepContentMounted ?? accordion.keepContentMounted

  const itemContext = React.useMemo<AccordionItemContextValue>(
    () => ({
      value,
      open,
      disabled: resolvedDisabled,
      compact: resolvedCompact,
      hideIndicator: resolvedHideIndicator,
      disableAnimation: resolvedDisableAnimation,
      keepContentMounted: resolvedKeepContentMounted,
      contentId: `${baseId}-content`,
      triggerId: `${baseId}-trigger`,
    }),
    [
      value,
      open,
      resolvedDisabled,
      resolvedCompact,
      resolvedHideIndicator,
      resolvedDisableAnimation,
      resolvedKeepContentMounted,
      baseId,
    ]
  )

  const isSplitted = accordion.variant === "splitted"
  const isSoft = accordion.variant === "soft"

  return (
    <AccordionItemContext.Provider value={itemContext}>
      <div
        data-slot="accordion-item"
        data-state={open ? "open" : "closed"}
        data-variant={accordion.variant}
        className={cn(
          isSplitted
            ? "rounded-lg bg-card px-3 shadow-card"
            : isSoft
              ? "rounded-xl px-5 transition-colors data-[state=open]:bg-muted"
              : accordion.showDivider
              ? "border-b last:border-b-0"
              : "border-b-0",
          className
        )}
        {...props}
      />
    </AccordionItemContext.Provider>
  )
}

/** سربرگ‌های فعال داخل همین آکاردئون، به ترتیب DOM. */
function getEnabledTriggers(from: HTMLElement): HTMLButtonElement[] {
  const root = from.closest('[data-slot="accordion"]')
  if (!root) return []
  return Array.from(
    root.querySelectorAll<HTMLButtonElement>(
      '[data-slot="accordion-trigger"]:not(:disabled)'
    )
  )
}

function AccordionTrigger({
  className,
  children,
  onClick,
  onKeyDown,
  ...props
}: React.ComponentProps<"button">) {
  const accordion = React.useContext(AccordionContext)
  const item = React.useContext(AccordionItemContext)

  return (
    <h3 className="flex">
      <button
        type="button"
        id={item?.triggerId}
        aria-expanded={item?.open}
        aria-controls={item?.contentId}
        disabled={item?.disabled}
        data-slot="accordion-trigger"
        data-state={item?.open ? "open" : "closed"}
        onClick={(event) => {
          onClick?.(event)
          if (event.defaultPrevented || item?.disabled) return
          if (item) accordion.toggle(item.value)
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (event.defaultPrevented) return
          if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key))
            return
          event.preventDefault()

          const items = getEnabledTriggers(event.currentTarget)
          const index = items.indexOf(event.currentTarget)
          if (index === -1 || items.length === 0) return

          let nextIndex = index
          if (event.key === "Home") nextIndex = 0
          else if (event.key === "End") nextIndex = items.length - 1
          else
            nextIndex =
              (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) %
              items.length

          items[nextIndex].focus()
        }}
        className={cn(
          "flex flex-1 cursor-pointer items-start justify-between gap-4 rounded-md text-start font-medium transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:text-placeholder [&[data-state=open]>svg]:rotate-180",
          item?.compact ? "py-2 text-sm" : "py-4 text-sm",
          className
        )}
        {...props}
      >
        {children}
        {!item?.hideIndicator &&
          (accordion.indicator === "plus" ? (
            // به‌علاوه در دایره که در حالتِ باز منها می‌شود؛ نمی‌چرخد.
            <span
              aria-hidden
              className="pointer-events-none flex size-6 shrink-0 items-center justify-center rounded-full border border-input text-muted-foreground [&>svg]:size-3.5"
            >
              {item?.open ? <MinusIcon /> : <PlusIcon />}
            </span>
          ) : (
            <ChevronDownIcon className="pointer-events-none size-4 shrink-0 translate-y-0.5 text-muted-foreground transition-transform duration-200" />
          ))}
      </button>
    </h3>
  )
}

function AccordionContent({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const item = React.useContext(AccordionItemContext)
  const open = Boolean(item?.open)
  const disableAnimation = Boolean(item?.disableAnimation)
  const keepContentMounted = Boolean(item?.keepContentMounted)

  const { shouldRender, ref: presenceRef } = usePresence(
    open || keepContentMounted
  )
  const [height, setHeight] = React.useState(0)
  const observerRef = React.useRef<ResizeObserver | null>(null)

  // چون این کامپوننت هنگام بسته‌شدن unmount نمی‌شود (فقط null برمی‌گرداند)،
  // یک افکت با dependency خالی فقط یک‌بار در کل عمر کامپوننت اجرا می‌شود؛
  // برای آیتم‌هایی که اول بسته‌اند، آن یک بار innerRef هنوز null است و
  // observer هیچ‌وقت دوباره وصل نمی‌شد. با ref-callback هر بار که div واقعاً
  // در DOM می‌آید دوباره اندازه‌گیری و observe می‌شود.
  const innerRef = React.useCallback((node: HTMLDivElement | null) => {
    observerRef.current?.disconnect()
    observerRef.current = null
    if (!node) return

    // اندازه‌گیری همزمان (پیش از رنگ‌آمیزی) تا انیمیشن باز شدن از همان
    // فریم اول ارتفاع درست را داشته باشد، نه یک پرش بعد از callback ناهمگام.
    setHeight(node.getBoundingClientRect().height)

    // contentRect پدینگ را حساب نمی‌کند؛ با پدینگِ پایینِ محتوا (pb-4) ارتفاع
    // کوتاه‌تر درمی‌آمد و ته محتوا بریده می‌شد. ارتفاعِ border-box مثل اندازه‌گیریِ اول.
    const observer = new ResizeObserver((entries) => {
      const box = entries[0].borderBoxSize?.[0]
      setHeight(box ? box.blockSize : entries[0].target.getBoundingClientRect().height)
    })
    observer.observe(node)
    observerRef.current = observer
  }, [])

  if (!shouldRender) return null

  return (
    <div
      ref={presenceRef}
      id={item?.contentId}
      role="region"
      aria-labelledby={item?.triggerId}
      aria-hidden={keepContentMounted && !open ? true : undefined}
      data-slot="accordion-content"
      data-state={open ? "open" : "closed"}
      style={
        { "--accordion-content-height": `${height}px` } as React.CSSProperties
      }
      className={cn(
        // data-[state=closed]:h-0 پس از پایان انیمیشن هم ارتفاع را صفر نگه
        // می‌دارد؛ چون keyframe بدون fill-mode:forwards است و بدونش وقتی
        // keepContentMounted فعال باشد محتوا دوباره به ارتفاع کامل برمی‌گردد.
        "overflow-hidden text-sm data-[state=closed]:h-0",
        !disableAnimation &&
          "data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
      )}
      {...props}
    >
      <div
        className={cn(
          item?.compact ? "pt-0 pb-2" : "pt-0 pb-4",
          "text-muted-foreground",
          className
        )}
        ref={innerRef}
      >
        {children}
      </div>
    </div>
  )
}

export {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  accordionVariants,
}
