"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { CheckIcon } from "@/components/icons"
import { toFaDigits } from "@/lib/persian"

type StepStatus = "complete" | "active" | "upcoming"
type StepperOrientation = "horizontal" | "vertical"

type StepperConnector = "dashed" | "solid"
type StepperIndicatorStyle = "circle" | "plain"

/**
 * رنگِ خطِ رابط از دو متغیرِ CSS می‌آید، نه از کلاسِ ثابت:
 *   --stepper-connector           بخشِ باقیمانده (پیش‌فرض --border)
 *   --stepper-connector-complete  بخشِ انجام‌شده (پیش‌فرض --primary)
 * پس برندی که خط را رنگِ دیگری می‌خواهد فقط همین دو را روی Stepper
 * بازنویسی می‌کند، بدون انتخاب‌گرِ عمیق روی ساختارِ داخلی.
 *
 * خط‌چین همان سایزِ دش‌ای است که روی بوردرِ کارت‌ها استفاده می‌شود، تا بخشِ
 * تکمیل‌شده و باقیمانده یک ریتمِ پیوسته باشند و فقط رنگشان فرق کند.
 */
const CONNECTOR_VARS =
  "[--stepper-connector:var(--border)] [--stepper-connector-complete:var(--primary)]"

function connectorClasses(
  connector: StepperConnector,
  axis: "x" | "y",
  complete: boolean
): string {
  if (connector === "solid") {
    return complete ? "bg-(--stepper-connector-complete)" : "bg-(--stepper-connector)"
  }
  return DASHED[axis][complete ? "complete" : "upcoming"]
}

// کلاس‌ها کامل و ثابت نوشته شده‌اند، نه با template string: Tailwind فقط
// رشته‌های کاملِ موجود در سورس را می‌سازد و کلاسِ ساخته‌شده در زمان اجرا
// هیچ CSSی نمی‌گرفت (خط‌چین اصلاً دیده نمی‌شد).
const DASHED = {
  x: {
    complete:
      "[background-image:repeating-linear-gradient(to_right,var(--stepper-connector-complete)_0,var(--stepper-connector-complete)_4px,transparent_4px,transparent_8px)]",
    upcoming:
      "[background-image:repeating-linear-gradient(to_right,var(--stepper-connector)_0,var(--stepper-connector)_4px,transparent_4px,transparent_8px)]",
  },
  y: {
    complete:
      "[background-image:repeating-linear-gradient(to_bottom,var(--stepper-connector-complete)_0,var(--stepper-connector-complete)_4px,transparent_4px,transparent_8px)]",
    upcoming:
      "[background-image:repeating-linear-gradient(to_bottom,var(--stepper-connector)_0,var(--stepper-connector)_4px,transparent_4px,transparent_8px)]",
  },
} as const

type StepperContextValue = {
  orientation: StepperOrientation
  connector: StepperConnector
  connectorGap: boolean
  indicator: StepperIndicatorStyle
  /** شاخصِ مرحلهٔ فعال؛ undefined یعنی StepperItem بیرون از Stepper است. */
  value?: number
}

const StepperContext = React.createContext<StepperContextValue>({
  orientation: "horizontal",
  connector: "solid",
  connectorGap: false,
  indicator: "circle",
})

/**
 * جایگاهِ هر فرزندِ Stepper. با context می‌رسد نه cloneElement، تا
 * StepperItemی که داخلِ کامپوننتِ پوشاننده یا Fragment است هم شاخصش را
 * بگیرد، و propهای صریحی که مصرف‌کننده روی StepperItem گذاشته بازنویسی نشوند.
 */
const StepperItemPositionContext = React.createContext<{
  index: number
  total: number
} | null>(null)

/** Fragmentها را باز می‌کند تا `<>…</>` یا `.map` داخلِ Fragment هم مرحله شمرده شود. */
function flattenSteps(children: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(children).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) &&
    child.type === React.Fragment
      ? flattenSteps(child.props.children)
      : [child]
  )
}

/**
 * value همیشه شاخصِ (0-based) مرحلهٔ فعال است؛ وضعیت هر StepperItem
 * (complete/active/upcoming)، شاخص، اولین/آخرین بودن و وضعیتِ مرحلهٔ قبلی
 * همه از مقایسهٔ همین شاخص با ترتیبِ فرزندان محاسبه می‌شوند، پس کافی است
 * `<Stepper value={step}><StepperItem>…</StepperItem></Stepper>` بنویسید.
 */
type StepperProps = React.ComponentProps<"div"> & {
  value: number
  orientation?: StepperOrientation
  /** سبکِ خطِ رابط: خط‌چین (پیش‌فرض) یا توپُر. */
  connector?: StepperConnector
  /** فاصلهٔ خطِ رابط از نشانگر؛ برای نشانگرهای آیکونی که نباید به خط بچسبند. */
  connectorGap?: boolean
  /**
   * ظاهرِ نشانگر: circle دایرهٔ حاشیه‌دار با شماره/تیک (پیش‌فرض)، plain فقط
   * خودِ icon بدون حاشیه و پس‌زمینه؛ برای وقتی هر مرحله تصویر یا آیکونِ
   * رنگیِ خودش را دارد.
   */
  indicator?: StepperIndicatorStyle
}

function Stepper({
  value,
  orientation = "horizontal",
  connector = "solid",
  connectorGap = false,
  indicator = "circle",
  className,
  children,
  ...props
}: StepperProps) {
  const items = flattenSteps(children)
  const total = items.length
  const context = React.useMemo(
    () => ({ orientation, connector, connectorGap, indicator, value }),
    [orientation, connector, connectorGap, indicator, value]
  )

  return (
    <StepperContext.Provider value={context}>
      <div
        data-slot="stepper"
        data-orientation={orientation}
        data-connector={connector}
        role="list"
        className={cn(
          "flex",
          CONNECTOR_VARS,
          // مراحلِ افقی حداقل عرض دارند؛ اگر در صفحهٔ باریک جا نشوند، ظرف
          // افقی اسکرول می‌خورد به‌جای این‌که عنوان‌ها روی هم بیفتند و خطِ رابط
          // به صفر برسد.
          orientation === "horizontal"
            ? "w-full items-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            : "flex-col items-stretch",
          className
        )}
        {...props}
      >
        {items.map((child, index) => (
          <StepperItemPositionContext.Provider
            key={React.isValidElement(child) && child.key != null ? child.key : index}
            value={{ index, total }}
          >
            {child}
          </StepperItemPositionContext.Provider>
        ))}
      </div>
    </StepperContext.Provider>
  )
}

function statusFor(index: number, value: number): StepStatus {
  return index < value ? "complete" : index === value ? "active" : "upcoming"
}

/**
 * status، prevStatus، stepIndex، isFirst و isLast داخلِ Stepper خودکار از
 * value و ترتیبِ فرزندان حساب می‌شوند؛ ندهیدشان. فقط برای override (مثلاً
 * مرحلهٔ ردشده‌ای که باید upcoming بماند) یا StepperItemِ تنها بیرون از
 * Stepper لازم‌اند.
 */
type StepperItemProps = React.ComponentProps<"div"> & {
  /** override؛ پیش‌فرض از value و جایگاهِ مرحله. */
  status?: StepStatus
  /** override؛ وضعیت مرحلهٔ قبلی، فقط برای رنگ نیمهٔ ابتدایی خط رابط افقی. */
  prevStatus?: StepStatus
  /** override؛ پیش‌فرض ترتیبِ این مرحله میان فرزندانِ Stepper (0-based). */
  stepIndex?: number
  /** override؛ پیش‌فرض از ترتیبِ فرزندان. */
  isFirst?: boolean
  /** override؛ پیش‌فرض از ترتیبِ فرزندان. */
  isLast?: boolean
  /**
   * محتوای نشانگر. تابع هم می‌پذیرد تا هر وضعیت آیکونِ خودش را بگیرد
   * (مثلاً تیکِ سبز برای انجام‌شده و آیکونِ رنگیِ مرحله برای بقیه)، بدون
   * اینکه مصرف‌کننده وضعیت را خودش حساب کند.
   */
  icon?: React.ReactNode | ((status: StepStatus) => React.ReactNode)
}

function StepperItem({
  status: statusProp,
  prevStatus: prevStatusProp,
  stepIndex: stepIndexProp,
  isFirst: isFirstProp,
  isLast: isLastProp,
  icon,
  className,
  children,
  ...props
}: StepperItemProps) {
  const { orientation, connector, connectorGap, value } = React.useContext(StepperContext)
  const position = React.useContext(StepperItemPositionContext)

  // propِ صریح همیشه برنده است؛ بعد جایگاه در Stepper؛ بیرون از Stepper همان
  // پیش‌فرض‌های قبلی (upcoming، شاخص ۰، نه اول نه آخر).
  const stepIndex = stepIndexProp ?? position?.index ?? 0
  const derived = value !== undefined && (position || stepIndexProp !== undefined)
  const status = statusProp ?? (derived ? statusFor(stepIndex, value) : "upcoming")
  const prevStatus =
    prevStatusProp ??
    (derived && stepIndex > 0 ? statusFor(stepIndex - 1, value) : undefined)
  const isFirst = isFirstProp ?? (position ? stepIndex === 0 : false)
  const isLast =
    isLastProp ?? (position ? position.index === position.total - 1 : false)
  const isHorizontal = orientation === "horizontal"
  const resolvedIcon = typeof icon === "function" ? icon(status) : icon

  return (
    <div
      data-slot="stepper-item"
      data-status={status}
      role="listitem"
      aria-current={status === "active" ? "step" : undefined}
      className={cn(
        isHorizontal
          ? "flex min-w-18 flex-1 flex-col items-center text-center"
          : "flex flex-1 items-stretch gap-3",
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "flex shrink-0",
          isHorizontal ? "w-full items-center" : "flex-col items-center"
        )}
      >
        {isHorizontal ? (
          <>
            {/* هر دو نیمهٔ خط، حتی برای اولین/آخرین مرحله، تا دایره همیشه
                دقیقاً وسط ستونِ خودش بنشیند؛ نیمهٔ سر/ته با invisible فضا
                را نگه می‌دارد بدون این‌که خطی نشان بدهد. */}
            <div
              data-slot="stepper-connector"
              data-status={prevStatus === "complete" ? "complete" : "upcoming"}
              className={cn(
                "h-px flex-1",
                connectorGap && "me-2",
                isFirst
                  ? "invisible"
                  : connectorClasses(connector, "x", prevStatus === "complete")
              )}
            />
            <StepperIndicator status={status} stepIndex={stepIndex} icon={resolvedIcon} />
            <div
              data-slot="stepper-connector"
              data-status={status === "complete" ? "complete" : "upcoming"}
              className={cn(
                "h-px flex-1",
                connectorGap && "ms-2",
                isLast ? "invisible" : connectorClasses(connector, "x", status === "complete")
              )}
            />
          </>
        ) : (
          <>
            <StepperIndicator status={status} stepIndex={stepIndex} icon={resolvedIcon} />
            {!isLast && (
              <div
                data-slot="stepper-connector"
                data-status={status === "complete" ? "complete" : "upcoming"}
                className={cn(
                  // بدونِ margin از دایره (مگر connectorGap): تا خط و دایره
                  // پیوسته بمانند. رنگِ تکمیل‌شده/باقیمانده فرق می‌کند ولی
                  // ریتمِ خط‌چین یکی می‌ماند (بدون گسستگی).
                  "w-px flex-1",
                  connectorGap && "mt-2",
                  connectorClasses(connector, "y", status === "complete")
                )}
              />
            )}
          </>
        )}
      </div>
      {/* فاصلهٔ عمودی بین مراحل (pb-8) روی ستونِ محتواست نه خودِ آیتم: ستونِ
          نشانگر هم‌قدِ همین ستون کش می‌آید، پس خطِ رابط تا دایرهٔ بعدی
          می‌رسد، حتی وقتی مرحله فقط یک خط عنوان دارد. min-h-20 فاصلهٔ دایره‌ها را برابر نگه می‌دارد، چه
          مرحله توضیح داشته باشد چه نه؛ در حالتِ افقی برچسب داخلِ ستونِ خودش می‌شکند تا به همسایه نچسبد. */}
      <div className={cn(isHorizontal ? "w-full mt-2 px-1.5 text-balance break-words" : ["pt-0.5", !isLast && "min-h-20 pb-8"])}>
        {children}
      </div>
    </div>
  )
}

function StepperIndicator({
  status,
  stepIndex,
  icon,
}: {
  status: StepStatus
  stepIndex: number
  icon?: React.ReactNode
}) {
  const { indicator } = React.useContext(StepperContext)

  return (
    <div
      data-slot="stepper-indicator"
      data-status={status}
      data-indicator={indicator}
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium transition-colors",
        indicator === "circle" && [
          "border-2",
          status === "complete" && "border-primary bg-primary text-primary-foreground",
          status === "active" && "border-primary bg-background text-primary",
          status === "upcoming" && "border-border bg-background text-muted-foreground",
        ],
        indicator === "plain" && [
          "[&>img]:size-full [&>svg]:size-full",
          status === "upcoming" ? "text-muted-foreground" : "text-primary",
        ]
      )}
    >
      {status === "complete" ? (
        icon ?? <CheckIcon className="size-4" />
      ) : (
        (icon ?? toFaDigits(stepIndex + 1))
      )}
    </div>
  )
}

function StepperTitle({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="stepper-title"
      className={cn("text-sm font-medium text-foreground", className)}
      {...props}
    />
  )
}

function StepperDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="stepper-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Stepper,
  StepperItem,
  StepperTitle,
  StepperDescription,
  type StepperProps,
  type StepperItemProps,
  type StepStatus,
  type StepperConnector,
  type StepperIndicatorStyle,
}
