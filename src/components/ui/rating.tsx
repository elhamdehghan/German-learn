"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { StarIcon } from "@/components/icons"
import { useControllableState } from "@/lib/primitives/use-controllable-state"
import { toFaDigits } from "@/lib/persian"
import { cn } from "@/lib/utils"

/**
 * امتیازِ ستاره‌ای: هم برای گرفتنِ نظر (فرمِ ثبتِ نظر) و هم برای نمایشِ
 * میانگین (کارتِ محصول).
 *
 * دسترس‌پذیری مثلِ RadioGroup است: کلِ ستاره‌ها یک radiogroup‌اند، فقط ستارهٔ
 * انتخاب‌شده در چرخهٔ Tab است و جهت‌نماها امتیاز را کم و زیاد می‌کنند. چون
 * ستاره‌ها در RTL از راست شروع می‌شوند، ArrowLeft امتیاز را «بیشتر» می‌کند.
 * حالتِ readOnly اصلاً دکمه نمی‌سازد: یک تصویر با برچسبِ «۴ از ۵».
 */
const ratingVariants = cva("inline-flex items-center", {
  variants: {
    size: {
      sm: "gap-0.5 [&_svg]:size-4",
      default: "gap-1 [&_svg]:size-5",
      lg: "gap-1 [&_svg]:size-7",
    },
  },
  defaultVariants: { size: "default" },
})

type RatingProps = Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> &
  VariantProps<typeof ratingVariants> & {
    value?: number
    defaultValue?: number
    onValueChange?: (value: number) => void
    /** تعدادِ ستاره‌ها. */
    max?: number
    /** فقط نمایش (مثلاً میانگینِ امتیازِ محصول)؛ مقدارِ اعشاری به نزدیک‌ترین نیم گرد می‌شود. */
    readOnly?: boolean
    disabled?: boolean
    /** کلیکِ دوباره روی همان ستاره امتیاز را صفر کند. */
    clearable?: boolean
    /** نامِ فیلد در فرم؛ یک input مخفی هم‌نام مقدار را می‌فرستد. */
    name?: string
    /** برچسبِ هر ستاره برای صفحه‌خوان؛ پیش‌فرض «۳ از ۵» (در emoji: «خیلی بد» تا «عالی»). */
    getLabel?: (value: number, max: number) => string
    /**
     * star: ستاره (پیش‌فرض)؛ number: دکمه‌های عددیِ ۱ تا max، مثلِ نظرسنجیِ
     * رضایت؛ emoji: چهره از ناراحت تا خوشحال (فقط برای ۳ یا ۵ گزینه).
     */
    variant?: "star" | "number" | "emoji"
    /** متنِ گزینهٔ زیرِ اشاره یا انتخاب‌شده زیرِ امتیاز دیده شود («خوب»). */
    showLabel?: boolean
  }

/** چهره‌ها و برچسب‌ها از بد به خوب؛ ۳ گزینه وسط و دو سرِ همان ۵ تاست. */
const FACES_5 = ["😞", "🙁", "😐", "🙂", "😄"]
const WORDS_5 = ["خیلی بد", "بد", "معمولی", "خوب", "عالی"]
const pick3 = <T,>(items: T[]) => [items[0], items[2], items[4]]

function emojiScale(max: number) {
  return max === 3
    ? { faces: pick3(FACES_5), words: pick3(WORDS_5) }
    : { faces: FACES_5, words: WORDS_5 }
}

/** «۴٫۵ از ۵»، با ممیزِ فارسی برای نیم‌ستاره. */
const defaultLabel = (value: number, max: number) =>
  `${toFaDigits(String(value).replace(".", "٫"))} از ${toFaDigits(max)}`

function Rating({
  className,
  size,
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  max = 5,
  readOnly = false,
  disabled = false,
  clearable = false,
  name,
  getLabel: getLabelProp,
  variant = "star",
  showLabel = false,
  ...props
}: RatingProps) {
  const emoji = variant === "emoji" ? emojiScale(max) : null
  const getLabel =
    getLabelProp ?? (emoji ? (value: number) => emoji.words[value - 1] ?? defaultLabel(value, max) : defaultLabel)
  // زیرنویسِ دیده‌شده: در مقیاسِ ۵تاییِ عددی کلمه («خوب») از تکرارِ «۴ از ۵» مفیدتر است.
  const caption = (value: number) =>
    getLabelProp || variant !== "number" || max !== 5
      ? getLabel(value, max)
      : `${toFaDigits(value)} از ۵: ${WORDS_5[value - 1]}`
  const [value, setValue] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  })
  const [hovered, setHovered] = React.useState<number | null>(null)
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])
  const stars = Array.from({ length: max }, (_, index) => index + 1)

  if (readOnly && variant !== "star") {
    // عدد و چهره نیم ندارند: فقط گزینهٔ انتخاب‌شده، به‌صورتِ یک تصویرِ برچسب‌دار.
    const chosen = Math.round(value)
    return (
      <div
        data-slot="rating"
        data-readonly=""
        data-variant={variant}
        role="img"
        aria-label={getLabel(chosen, max)}
        className={cn("inline-flex items-center gap-2", className)}
        {...props}
      >
        {emoji ? (
          <span className={cn(emojiSize[size ?? "default"])}>{emoji.faces[chosen - 1]}</span>
        ) : (
          <span className={cn(numberItem({ size }), "bg-primary text-primary-foreground")}>{toFaDigits(chosen)}</span>
        )}
        {showLabel && <span className="text-sm text-muted-foreground">{getLabel(chosen, max)}</span>}
      </div>
    )
  }

  if (readOnly) {
    const rounded = Math.round(value * 2) / 2
    return (
      <div
        data-slot="rating"
        data-readonly=""
        role="img"
        aria-label={getLabel(rounded, max)}
        className={cn(ratingVariants({ size }), className)}
        {...props}
      >
        {stars.map((star) => (
          <Star key={star} fill={rounded >= star ? "full" : rounded >= star - 0.5 ? "half" : "empty"} />
        ))}
      </div>
    )
  }

  const shown = hovered ?? value
  const focusable = value > 0 ? value : 1

  const choose = (star: number) => {
    setValue(clearable && star === value ? 0 : star)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, star: number) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    const forward = rtl ? "ArrowLeft" : "ArrowRight"
    const backward = rtl ? "ArrowRight" : "ArrowLeft"
    let next: number | null = null
    if (event.key === forward || event.key === "ArrowUp") next = Math.min(max, star + 1)
    else if (event.key === backward || event.key === "ArrowDown") next = Math.max(1, star - 1)
    else if (event.key === "Home") next = 1
    else if (event.key === "End") next = max
    if (next === null) return
    event.preventDefault()
    setValue(next)
    refs.current[next - 1]?.focus()
  }

  return (
    <div
      data-slot="rating"
      role="radiogroup"
      aria-disabled={disabled || undefined}
      data-variant={variant}
      className={cn(
        variant === "star" ? ratingVariants({ size }) : "inline-flex flex-wrap items-center gap-1.5",
        showLabel && "flex-col items-start gap-1",
        className
      )}
      onMouseLeave={() => setHovered(null)}
      {...props}
    >
      <span className={cn(showLabel ? "inline-flex flex-wrap items-center" : "contents", variant === "star" ? "gap-1" : "gap-1.5")}>
      {stars.map((star) => (
        <button
          key={star}
          ref={(node) => {
            refs.current[star - 1] = node
          }}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={getLabel(star, max)}
          tabIndex={star === focusable ? 0 : -1}
          disabled={disabled}
          data-slot="rating-item"
          onClick={() => choose(star)}
          onMouseEnter={() => setHovered(star)}
          onKeyDown={(event) => onKeyDown(event, star)}
          data-selected={value === star || undefined}
          data-active={(variant === "star" ? shown >= star : shown === star) || undefined}
          className={cn(
            "cursor-pointer outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed",
            variant === "star" && "rounded-sm transition-transform enabled:hover:scale-110",
            variant === "number" &&
              cn(
                numberItem({ size }),
                "border border-border bg-background text-foreground hover:bg-accent",
                "data-[selected]:border-primary data-[selected]:bg-primary data-[selected]:text-primary-foreground",
                "disabled:bg-muted disabled:text-placeholder data-[selected]:disabled:border-border"
              ),
            variant === "emoji" &&
              cn(
                emojiSize[size ?? "default"],
                // چهره‌ها تا اشاره یا انتخاب خاکستری‌اند (فیلتر، نه شفافیت) تا انتخاب‌شده روشن دیده شود.
                // انتخاب فقط با رنگی‌شدن و بزرگ‌تر شدن دیده می‌شود؛ بدونِ حلقه یا پس‌زمینه.
                "rounded-full leading-none grayscale transition-[filter,transform] data-[active]:scale-125 data-[active]:grayscale-0"
              )
          )}
        >
          {variant === "star" ? (
            <Star fill={shown >= star ? "full" : "empty"} disabled={disabled} />
          ) : variant === "number" ? (
            toFaDigits(star)
          ) : (
            <span aria-hidden>{emoji?.faces[star - 1]}</span>
          )}
        </button>
      ))}
      </span>
      {showLabel && (
        <span className="min-h-5 text-sm text-muted-foreground" aria-hidden>
          {shown > 0 ? caption(shown) : ""}
        </span>
      )}
      {name && <input type="hidden" name={name} value={value || ""} disabled={disabled} />}
    </div>
  )
}

const numberItem = cva(
  "flex items-center justify-center rounded-md font-medium tabular-nums transition-colors",
  {
    variants: {
      size: {
        sm: "size-7 text-xs",
        default: "size-9 text-sm",
        lg: "size-11 text-base",
      },
    },
    defaultVariants: { size: "default" },
  }
)

const emojiSize = { sm: "p-0.5 text-xl", default: "p-1 text-2xl", lg: "p-1.5 text-4xl" } as const

/**
 * ستارهٔ پر رنگِ warning می‌گیرد و خالی فقط خطِ دور؛ هیچ‌کدام شفافیت
 * ندارند. ستارهٔ نیمه یک برشِ نصفه از ستارهٔ پر روی ستارهٔ خالی است که
 * از «ابتدای» جهت پر می‌شود.
 */
function Star({ fill, disabled }: { fill: "full" | "half" | "empty"; disabled?: boolean }) {
  const filled = disabled ? "text-placeholder" : "text-warning"
  if (fill === "half") {
    return (
      <span className="relative inline-flex">
        <StarIcon fill="none" strokeWidth={1.5} className="text-muted-foreground" />
        <span className="absolute inset-y-0 start-0 w-1/2 overflow-hidden">
          <StarIcon className={filled} />
        </span>
      </span>
    )
  }
  return fill === "full" ? (
    <StarIcon className={filled} />
  ) : (
    <StarIcon fill="none" strokeWidth={1.5} className="text-muted-foreground" />
  )
}

export { Rating, ratingVariants, type RatingProps }
