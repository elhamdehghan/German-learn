"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { AvatarMaleIcon } from "@/components/icons"
import { toFaDigits } from "@/lib/persian"
import { cn } from "@/lib/utils"

type ImageLoadingStatus = "idle" | "loading" | "loaded" | "error"

/**
 * رنگ آواتار هم مثل Button با دو متغیر CSS منتقل می‌شود: --avatar برای
 * پس‌زمینه و --avatar-foreground برای متنِ/آیکونِ روی آن. رنگ «default»
 * چیزی روی این دو متغیر نمی‌گذارد؛ AvatarFallback در آن حالت رنگ خنثای
 * قبلی (bg-muted) را نگه می‌دارد تا ظاهر تاریخی کامپوننت عوض نشود.
 */
const avatarVariants = cva(
  "relative flex shrink-0 items-center justify-center overflow-hidden outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
  {
    variants: {
      size: {
        sm: "size-6 text-[10px]",
        default: "size-8 text-sm",
        lg: "size-12 text-base",
      },
      color: {
        default: "",
        primary:
          "[--avatar:var(--color-primary)] [--avatar-foreground:var(--color-primary-foreground)]",
        secondary:
          "[--avatar:var(--color-secondary)] [--avatar-foreground:var(--color-secondary-foreground)]",
        success:
          "[--avatar:var(--color-success)] [--avatar-foreground:var(--color-success-foreground)]",
        warning:
          "[--avatar:var(--color-warning)] [--avatar-foreground:var(--color-warning-foreground)]",
        destructive:
          "[--avatar:var(--color-destructive)] [--avatar-foreground:var(--color-destructive-foreground)]",
      },
      radius: {
        none: "rounded-none",
        sm: "rounded-sm",
        md: "rounded-md",
        lg: "rounded-lg",
        full: "rounded-full",
      },
      bordered: {
        true: "ring-2 ring-offset-2 ring-offset-background",
      },
      disabled: {
        true: "pointer-events-none grayscale",
      },
    },
    compoundVariants: [
      { bordered: true, color: "default", class: "ring-border" },
      { bordered: true, color: "primary", class: "ring-(color:--avatar)" },
      { bordered: true, color: "secondary", class: "ring-(color:--avatar)" },
      { bordered: true, color: "success", class: "ring-(color:--avatar)" },
      { bordered: true, color: "warning", class: "ring-(color:--avatar)" },
      {
        bordered: true,
        color: "destructive",
        class: "ring-(color:--avatar)",
      },
    ],
    defaultVariants: {
      size: "default",
      color: "default",
      radius: "full",
    },
  }
)

const avatarFallbackVariants = cva(
  "flex size-full items-center justify-center font-medium",
  {
    variants: {
      color: {
        default: "bg-muted text-foreground",
        primary: "bg-(color:--avatar) text-(color:--avatar-foreground)",
        secondary: "bg-(color:--avatar) text-(color:--avatar-foreground)",
        success: "bg-(color:--avatar) text-(color:--avatar-foreground)",
        warning: "bg-(color:--avatar) text-(color:--avatar-foreground)",
        destructive: "bg-(color:--avatar) text-(color:--avatar-foreground)",
      },
    },
    defaultVariants: { color: "default" },
  }
)

type AvatarColor = VariantProps<typeof avatarVariants>["color"]
type AvatarSize = VariantProps<typeof avatarVariants>["size"]
type AvatarRadius = VariantProps<typeof avatarVariants>["radius"]

const AvatarContext = React.createContext<{
  status: ImageLoadingStatus
  setStatus: React.Dispatch<React.SetStateAction<ImageLoadingStatus>>
  color: AvatarColor
}>({ status: "idle", setStatus: () => {}, color: "default" })

type AvatarGroupContextValue = {
  size?: AvatarSize
  color?: AvatarColor
  radius?: AvatarRadius
  bordered?: boolean
  disabled?: boolean
}

const AvatarGroupContext =
  React.createContext<AvatarGroupContextValue | null>(null)

/**
 * جایگزین حرف اول برای نام‌های چندبخشی (مثلاً «علی محمدی» یا «Eli
 * Karimi»): حرف اول دو بخش اول. برای نام تک‌بخشی (مثل «الناز» یا «Eli»)
 * دو نویسهٔ اول همان بخش. toUpperCase روی حروف فارسی بی‌اثر است، پس یک
 * تابع برای هر دو زبان کافی است.
 */
function getInitialsFromName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ""
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase()
  return (words[0]!.charAt(0) + words[1]!.charAt(0)).toUpperCase()
}

type AvatarProps = Omit<React.ComponentProps<"span">, "color"> &
  VariantProps<typeof avatarVariants> & {
    /** نام صاحب آواتار؛ اگر src نباشد یا بارگذاری نشود، حروف اول آن جایگزین می‌شود. */
    name?: string
    /** آدرس تصویر. */
    src?: string
    /** متن جایگزین تصویر؛ نبود آن از name پر می‌شود. */
    alt?: string
    /** آیکون جایگزین دلخواه به‌جای حروف اول (وقتی name نیست). */
    icon?: React.ReactNode
    /** تابع استخراج حروف اول از name؛ پیش‌فرض فارسی/انگلیسی را پوشش می‌دهد. */
    getInitials?: (name: string) => string
    /** آواتار قابل فوکوس با کیبورد باشد (وقتی خودش کلیک‌پذیر نیست ولی تمرکزپذیری لازم است). */
    focusable?: boolean
  }

function Avatar({
  className,
  size,
  color,
  radius,
  bordered,
  disabled,
  focusable = false,
  name,
  src,
  alt,
  icon,
  getInitials = getInitialsFromName,
  children,
  tabIndex,
  ...props
}: AvatarProps) {
  const [status, setStatus] = React.useState<ImageLoadingStatus>("idle")
  const group = React.useContext(AvatarGroupContext)

  const resolvedSize = size ?? group?.size ?? "default"
  const resolvedColor = color ?? group?.color ?? "default"
  const resolvedRadius = radius ?? group?.radius ?? "full"
  const resolvedBordered = bordered ?? group?.bordered ?? false
  const resolvedDisabled = disabled ?? group?.disabled ?? false
  const canFocus = focusable && !resolvedDisabled
  const resolvedAlt = alt ?? name ?? "آواتار"

  return (
    <AvatarContext.Provider
      value={{ status, setStatus, color: resolvedColor }}
    >
      <span
        data-slot="avatar"
        data-disabled={resolvedDisabled ? "" : undefined}
        aria-disabled={resolvedDisabled || undefined}
        tabIndex={canFocus ? (tabIndex ?? 0) : tabIndex}
        className={cn(
          avatarVariants({
            size: resolvedSize,
            color: resolvedColor,
            radius: resolvedRadius,
            bordered: resolvedBordered,
            disabled: resolvedDisabled,
          }),
          className
        )}
        {...props}
      >
        {children ?? (
          <>
            {src ? <AvatarImage src={src} alt={resolvedAlt} /> : null}
            <AvatarFallback>
              {icon ??
                (name ? (
                  getInitials(name)
                ) : (
                  <AvatarMaleIcon className="size-[95%] translate-y-1 text-[color-mix(in_oklab,var(--muted-foreground)_55%,var(--muted))]" />
                ))}
            </AvatarFallback>
          </>
        )}
      </span>
    </AvatarContext.Provider>
  )
}

function AvatarImage({
  className,
  src,
  ...props
}: React.ComponentProps<"img">) {
  const { status, setStatus } = React.useContext(AvatarContext)

  React.useEffect(() => {
    if (!src) {
      setStatus("error")
      return
    }

    let isMounted = true
    setStatus("loading")

    // با یک Image خارج از صفحه پیش‌بارگذاری می‌کنیم تا وقتی img واقعی
    // رندر می‌شود از کش مرورگر فوری بیاید — بدون یک فریم فلش‌زدنِ عکسِ خالی.
    const preload = new window.Image()
    preload.onload = () => isMounted && setStatus("loaded")
    preload.onerror = () => isMounted && setStatus("error")
    preload.src = src as string

    return () => {
      isMounted = false
    }
  }, [src, setStatus])

  if (status !== "loaded") return null

  return (
    // next/image عمداً استفاده نمی‌شود: این فایل به پروژهٔ کاربر کپی می‌شود و
    // باید در Vite و پورت‌های Vue/Svelte/Angular هم کامپایل شود، جایی که
    // next/image وجود ندارد.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      data-slot="avatar-image"
      src={src}
      // نامِ کاربر معمولاً کنارِ آواتار نوشته شده و AvatarFallback هم همان را
      // تکرار می‌کند، پس تصویر پیش‌فرض تزئینی است و alt خالی می‌گیرد تا
      // صفحه‌خوان یک اسم را دو بار نخواند. با پاس‌دادن alt قابل بازنویسی است.
      alt=""
      // object-cover: عکسِ عمودی یا افقی در قابِ گرد کشیده نمی‌شود، برش می‌خورد.
      className={cn("aspect-square size-full object-cover", className)}
      {...props}
    />
  )
}

const AUTO_TONES = [
  "bg-primary-subtle text-primary-subtle-foreground",
  "bg-success-subtle text-success-subtle-foreground",
  "bg-warning-subtle text-warning-subtle-foreground",
  "bg-destructive-subtle text-destructive-subtle-foreground",
  "bg-info-subtle text-info-subtle-foreground",
  "bg-violet-subtle text-violet-subtle-foreground",
]

function hashText(value: string) {
  let h = 0
  for (const ch of value) h = (h * 31 + ch.codePointAt(0)!) >>> 0
  return h
}

function AvatarFallback({
  className,
  delayMs,
  ...props
}: React.ComponentProps<"span"> & { delayMs?: number }) {
  const { status, color } = React.useContext(AvatarContext)
  const [canRender, setCanRender] = React.useState(delayMs === undefined)

  React.useEffect(() => {
    if (delayMs === undefined) return
    const timer = window.setTimeout(() => setCanRender(true), delayMs)
    return () => window.clearTimeout(timer)
  }, [delayMs])

  if (status === "loaded" || !canRender) return null

  // بدون رنگِ صریح، رنگِ ملایمِ آواتار از رویِ متنِ حروفِ اولش ثابت انتخاب می‌شود؛
  // فهرستی از آواتارهای خاکستریِ یکسان وایرفریم به نظر می‌رسد.
  const text = typeof props.children === "string" ? props.children : ""
  const tone = color === "default" && text ? AUTO_TONES[hashText(text) % AUTO_TONES.length] : undefined

  return (
    <span
      data-slot="avatar-fallback"
      className={cn(avatarFallbackVariants({ color }), tone, className)}
      {...props}
    />
  )
}

type AvatarGroupProps = Omit<React.ComponentProps<"div">, "color"> &
  AvatarGroupContextValue & {
    /** بیشینهٔ آواتارهای نمایش‌داده‌شده؛ نبود آن یعنی همه نمایش داده شوند. */
    max?: number
    /** تعداد پنهان را دستی مشخص می‌کند (مستقل از max)، برای وقتی فرزندان کامل رندر نشده‌اند. */
    total?: number
    /** چیدمان شبکه‌ای به‌جای روی‌هم‌افتادگی. */
    grid?: boolean
    /** آواتار «+N» سفارشی به‌جای پیش‌فرض. */
    renderCount?: (count: number) => React.ReactNode
  }

function AvatarGroup({
  className,
  children,
  size,
  color,
  radius,
  bordered,
  disabled,
  max,
  total,
  grid = false,
  renderCount,
  ...props
}: AvatarGroupProps) {
  const items = React.Children.toArray(children)
  const visible = max != null ? items.slice(0, max) : items
  const hiddenCount =
    total ?? (max != null ? Math.max(items.length - max, 0) : 0)

  return (
    <AvatarGroupContext.Provider
      value={{ size, color, radius, bordered, disabled }}
    >
      <div
        data-slot="avatar-group"
        role="group"
        className={cn(
          "flex items-center",
          grid
            ? "grid w-max grid-cols-4 gap-3"
            : [
                // border نه ring، چون ring از همان متغیرهای CSS استفاده می‌کند
                // که bordered خودِ Avatar هم روشن می‌کند؛ اگر هر دو ring
                // می‌بودند، روی هم می‌نشستند و میزان هم‌پوشانی بین آواتارهای
                // bordered و معمولی در یک گروه ناهم‌اندازه به نظر می‌رسید.
                "[&>[data-slot=avatar]]:border-2 [&>[data-slot=avatar]]:border-background",
                // margin-start (نه end) روی همه به‌جز اولی، تا هر آواتار به
                // سمت آواتار *قبلی* کشیده شود؛ margin-end باعث می‌شد فاصلهٔ
                // اولین جفت اصلاً کم نشود و هم‌پوشانی جفت‌های بعدی تصادفی‌جمع
                // شود (نامنظم به‌جای یکسان).
                "[&>[data-slot=avatar]]:-ms-2 [&>[data-slot=avatar]:first-child]:ms-0",
                "[&>[data-slot=avatar]]:transition-transform [&>[data-slot=avatar]]:hover:z-10 [&>[data-slot=avatar]]:hover:-translate-y-1",
              ],
          className
        )}
        {...props}
      >
        {visible}
        {hiddenCount > 0
          ? (renderCount ??
              // آیکون به‌جای name، چون getInitials پیش‌فرض هر نام تک‌بخشی را
              // به دو نویسه کوتاه می‌کند و «+۱۲۰» را به‌غلط «+۱» می‌کرد.
              ((count) => (
                <Avatar icon={`+${toFaDigits(count)}`} className="text-[11px]" />
              )))(hiddenCount)
          : null}
      </div>
    </AvatarGroupContext.Provider>
  )
}

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarGroup,
  avatarVariants,
  type AvatarProps,
  type AvatarGroupProps,
}
