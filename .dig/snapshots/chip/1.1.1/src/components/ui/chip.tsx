import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { XIcon } from "@/components/icons"
import { cn } from "@/lib/utils"
import { Slot } from "@/lib/primitives/slot"

/**
 * رنگ Chip هم مثل Badge/Button با متغیرهای CSS منتقل می‌شود: --chip/--chip-foreground
 * برای پس‌زمینهٔ توپر و --chip-subtle/--chip-subtle-foreground برای پس‌زمینهٔ ملایم
 * (از توکن‌های `-subtle`). محور color فقط این چهار متغیر را ست می‌کند و محور variant
 * تصمیم می‌گیرد رنگ کجا بنشیند. برخلاف Badge، اینجا ظاهر تاریخیِ خاصی برای حفظ‌کردن
 * وجود ندارد، پس نیازی به compoundVariants برای color:default
 * نیست — همان مسیر یکنواختِ متغیر CSS برای هر رنگ کافی است.
 *
 * پنج‌تای اول (default/primary/success/warning/destructive) و info معنایی‌اند؛
 * violet/indigo/cyan/orange/pink بی‌معنا و برای برچسب‌زدن موضوعی (پلن، دسته، تگ) هستند
 * — همان چهارتایی که روی Badge هم اضافه شده، رنگ‌شان از یک توکن مشترک می‌آید.
 */
const chipVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 rounded-full border-(length:--border-width-fine) px-2 text-xs font-medium leading-none whitespace-nowrap transition-[color,background-color,border-color,box-shadow] outline-none focus-visible:border-(color:--chip) focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-(color:--chip) focus-visible:ring-0 focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--chip)_12%,var(--color-background))] aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-invalid:focus-visible:outline-destructive aria-invalid:focus-visible:shadow-[0_0_0_2px_color-mix(in_oklab,var(--color-destructive)_12%,var(--color-background))] dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        // پرشدگیِ توپر خودش کنتراست کافی دارد؛ حاشیهٔ ظریف روی رنگِ اشباع‌شده
        // فقط کثیف دیده می‌شود، پس اینجا شفاف می‌ماند اما فضایش رزرو است.
        primary:
          "border-transparent bg-(color:--chip) text-(color:--chip-foreground) [a&]:hover:brightness-95 dark:[a&]:hover:brightness-125",
        secondary: "bg-secondary text-(color:--chip-subtle-foreground) [a&]:hover:bg-secondary/80",
        tertiary:
          "bg-transparent text-(color:--chip-subtle-foreground) [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        soft: "bg-(color:--chip-subtle) text-(color:--chip-subtle-foreground) [a&]:hover:bg-(color:--chip-subtle)/70",
      },
      color: {
        default:
          "[--chip:var(--color-foreground)] [--chip-foreground:var(--color-background)] [--chip-subtle:var(--color-muted)] [--chip-subtle-foreground:var(--color-foreground)]",
        primary:
          "[--chip:var(--color-primary)] [--chip-foreground:var(--color-primary-foreground)] [--chip-subtle:var(--color-primary-subtle)] [--chip-subtle-foreground:var(--color-primary-subtle-foreground)]",
        success:
          "[--chip:var(--color-success)] [--chip-foreground:var(--color-success-foreground)] [--chip-subtle:var(--color-success-subtle)] [--chip-subtle-foreground:var(--color-success-subtle-foreground)]",
        warning:
          "[--chip:var(--color-warning)] [--chip-foreground:var(--color-warning-foreground)] [--chip-subtle:var(--color-warning-subtle)] [--chip-subtle-foreground:var(--color-warning-subtle-foreground)]",
        destructive:
          "[--chip:var(--color-destructive)] [--chip-foreground:var(--color-destructive-foreground)] [--chip-subtle:var(--color-destructive-subtle)] [--chip-subtle-foreground:var(--color-destructive-subtle-foreground)]",
        info: "[--chip:var(--color-info)] [--chip-foreground:var(--color-info-foreground)] [--chip-subtle:var(--color-info-subtle)] [--chip-subtle-foreground:var(--color-info-subtle-foreground)]",
        violet:
          "[--chip:var(--color-violet)] [--chip-foreground:var(--color-violet-foreground)] [--chip-subtle:var(--color-violet-subtle)] [--chip-subtle-foreground:var(--color-violet-subtle-foreground)]",
        indigo:
          "[--chip:var(--color-indigo)] [--chip-foreground:var(--color-indigo-foreground)] [--chip-subtle:var(--color-indigo-subtle)] [--chip-subtle-foreground:var(--color-indigo-subtle-foreground)]",
        cyan: "[--chip:var(--color-cyan)] [--chip-foreground:var(--color-cyan-foreground)] [--chip-subtle:var(--color-cyan-subtle)] [--chip-subtle-foreground:var(--color-cyan-subtle-foreground)]",
        orange:
          "[--chip:var(--color-orange)] [--chip-foreground:var(--color-orange-foreground)] [--chip-subtle:var(--color-orange-subtle)] [--chip-subtle-foreground:var(--color-orange-subtle-foreground)]",
        pink:
          "[--chip:var(--color-pink)] [--chip-foreground:var(--color-pink-foreground)] [--chip-subtle:var(--color-pink-subtle)] [--chip-subtle-foreground:var(--color-pink-subtle-foreground)]",
      },
      size: {
        default: "h-8 px-2.5 text-sm/none [&>svg]:size-3.5",
        sm: "h-5 px-1.5 text-[10px]/none [&>svg]:size-2.5",
        lg: "h-9 px-3 text-sm/none [&>svg]:size-4",
      },
    },
    defaultVariants: {
      variant: "secondary",
      color: "default",
      size: "default",
    },
  }
)

type ChipProps = Omit<React.ComponentProps<"span">, "color"> &
  VariantProps<typeof chipVariants> & {
    asChild?: boolean
  }

function Chip({
  className,
  variant = "secondary",
  color = "default",
  size = "default",
  asChild = false,
  children,
  ...props
}: ChipProps) {
  const Comp = asChild ? Slot : "span"
  const content =
    typeof children === "string" || typeof children === "number" ? (
      <ChipLabel>{children}</ChipLabel>
    ) : (
      children
    )

  return (
    <Comp
      data-slot="chip"
      data-variant={variant}
      data-color={color}
      data-size={size}
      className={cn(chipVariants({ variant, color, size, className }))}
      {...props}
    >
      {content}
    </Comp>
  )
}

/**
 * برچسبِ متنیِ داخل Chip؛ وقتی فرزند Chip یک رشته یا عدد باشد خودکار در همین
 * زیرکامپوننت پیچیده می‌شود (نگاه کنید به Chip بالا)، ولی برای ترکیب دستی با
 * آیکون هم می‌توان مستقیم استفاده کرد.
 */
function ChipLabel({ className, ...props }: React.ComponentProps<"span">) {
  const isPrimitiveLabel =
    typeof props.children === "string" || typeof props.children === "number"
  const labelText = isPrimitiveLabel ? String(props.children).trim() : ""
  const needsOpticalOffset =
    isPrimitiveLabel &&
    (/[A-Za-z]/.test(labelText) || /^[0-9۰-۹٠-٩.,:+\-/%\s]+$/.test(labelText))

  return (
    <span
      data-slot="chip-label"
      data-optical-offset={needsOpticalOffset ? "true" : undefined}
      className={cn(
        "px-0.5 data-[optical-offset=true]:translate-y-px",
        className
      )}
      {...props}
    />
  )
}

/**
 * دکمهٔ حذفِ Chip (الگوی «چیپ حذف‌شدنی»، مثل فیلتر فعال یا برچسبِ چندانتخابی).
 * ضربدر با currentColor رنگ می‌گیرد — یعنی از متنِ همان Chip (که رنگش با
 * variant/color فرق می‌کند) ارث می‌برد و نیازی به دانستنِ رنگ Chip ندارد.
 *
 * پس‌زمینهٔ دایره فقط روی هاور/فوکوس ظاهر می‌شود و مستقیم به foreground/
 * background صفحه می‌رود (نه یک تکهٔ نیم‌شفاف از رنگِ خودِ Chip)؛ چون رنگ
 * Chip در حالت‌های مختلف (primary توپر، soft/secondary ملایم، tertiary بدون
 * پس‌زمینه) خیلی فرق می‌کند، این‌طور تضاد دایره با هر پس‌زمینه‌ای تضمین‌شده
 * می‌ماند، ولی اگر همان دایره را با opacity از رنگِ خودِ Chip می‌ساختیم،
 * دقیقاً روی variant=soft با پس‌زمینهٔ Chip یکی می‌شد و دیده نمی‌شد.
 */
function ChipCloseButton({
  className,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      data-slot="chip-close-button"
      className={cn(
        // دایرهٔ ۱۴ پیکسلی ولی ناحیهٔ لمسِ ۳۸ با ::after، بی‌آنکه اندازهٔ چیپ تغییر کند.
        "relative -me-0.5 inline-flex size-3.5 shrink-0 items-center justify-center rounded-full text-current after:absolute after:-inset-3 after:content-[''] outline-none transition-colors hover:bg-foreground hover:text-background focus-visible:bg-foreground focus-visible:text-background focus-visible:ring-2 focus-visible:ring-ring/50 [&>svg]:size-2.5",
        className
      )}
      {...props}
    >
      <XIcon />
      <span className="sr-only">حذف</span>
    </button>
  )
}

export { Chip, ChipLabel, ChipCloseButton, chipVariants, type ChipProps }
