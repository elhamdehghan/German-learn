"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { toFaDigits } from "@/lib/persian"

type TicketStop = {
  /** ساعت به شکلِ «07:25»؛ ارقام خودکار فارسی می‌شوند. */
  time: string
  /** شهر، ایستگاه یا فرودگاه. */
  place: React.ReactNode
  /** مقدارِ ماشینی برای time، مثلاً «2026-10-19T07:25». */
  dateTime?: string
}

type TicketCardProps = Omit<React.ComponentProps<"article">, "title"> & {
  departure: TicketStop
  arrival: TicketStop & {
    /** رسیدن در روزِ بعد؛ کنارِ ساعت «+۱» می‌آید. */
    nextDay?: boolean
  }
  /** مدتِ سفر روی خطِ مسیر، مثلاً «۸ ساعت و ۴۵ دقیقه». */
  duration?: React.ReactNode
  /** آیکونِ وسیله وسطِ خطِ مسیر (قطار، هواپیما، اتوبوس). */
  icon?: React.ReactNode
  /** لوگو یا Avatarِ شرکت. */
  logo?: React.ReactNode
  /** نامِ شرکت یا قطار، مثلاً «۴ ستاره سالنی پردیس». */
  operator?: React.ReactNode
  /** ردیف‌های جزئیات (TicketCardDetail): تاریخ، شمارهٔ قطار یا پرواز، بار مجاز. */
  details?: React.ReactNode
  /** برچسب‌های نوعِ واگن یا کلاس (Badge). */
  tags?: React.ReactNode
  /** صندلیِ باقی‌مانده؛ از lowSeats کمتر که شد قرمز می‌شود. */
  seatsLeft?: number
  /** آستانهٔ «کم ماندن». پیش‌فرض ۱۰. */
  lowSeats?: number
  /** قیمتِ قالب‌بندی‌شده، مثلاً formatCurrency(760000). */
  price?: React.ReactNode
  /** قیمتِ پیش از تخفیف، خط‌خورده. */
  originalPrice?: React.ReactNode
  priceLabel?: React.ReactNode
  /** دکمهٔ خرید؛ در حالتِ تکمیلِ ظرفیت هم می‌تواند «خبرم کن» باشد. */
  action?: React.ReactNode
  /** تکمیلِ ظرفیت: سرِ کارت تیره با نشانِ قرمز، قیمت و صندلی پنهان. */
  soldOut?: boolean
  soldOutLabel?: React.ReactNode
  /** متنِ کنارِ نشان در سرِ کارتِ تکمیل‌شده، مثلاً «قطارِ بعدی ساعتِ ۲۳:۴۵». */
  soldOutHint?: React.ReactNode
}

/**
 * کارتِ نتیجهٔ جست‌وجوی بلیت (قطار، پرواز، اتوبوس): ساعتِ حرکت و رسیدن با شهرها روی یک خطِ مسیر،
 * شرکت با لوگو، جزئیات و برچسبِ کلاس، و پایینِ کارت صندلیِ باقی‌مانده، قیمتِ هر بزرگسال و دکمهٔ خرید.
 * تکمیلِ ظرفیت سرِ کارت را تیره (inverse) می‌کند و نشانِ قرمز می‌گذارد تا در فهرستِ بلند پیدا باشد.
 */
function TicketCard({
  departure,
  arrival,
  duration,
  icon,
  logo,
  operator,
  details,
  tags,
  seatsLeft,
  lowSeats = 10,
  price,
  originalPrice,
  priceLabel = "قیمت برای هر بزرگسال",
  action,
  soldOut = false,
  soldOutLabel = "تکمیلِ ظرفیت",
  soldOutHint,
  className,
  ...props
}: TicketCardProps) {
  const headingId = React.useId()
  const low = seatsLeft !== undefined && seatsLeft <= lowSeats
  const hasFooter = !soldOut ? price !== undefined || action || seatsLeft !== undefined : Boolean(action)

  return (
    <article
      data-slot="ticket-card"
      data-sold-out={soldOut ? "" : undefined}
      aria-labelledby={headingId}
      className={cn("@container flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-card", className)}
      {...props}
    >
      <h3 id={headingId} className="sr-only">
        {operator}، {departure.place} ساعتِ {toFaDigits(departure.time)} به {arrival.place} ساعتِ {toFaDigits(arrival.time)}
        {soldOut && <>، {soldOutLabel}</>}
      </h3>

      {soldOut && (
        <div data-slot="ticket-card-sold-out" className="flex flex-wrap items-center gap-3 bg-inverse px-4 py-3 text-[var(--dig-white)] @min-[32rem]:px-5">
          <Badge color="destructive" size="lg" className="font-bold">{soldOutLabel}</Badge>
          {soldOutHint && <span className="min-w-0 text-sm text-[var(--dig-slate-200)]">{soldOutHint}</span>}
        </div>
      )}

      <div className="grid min-w-0 gap-5 p-4 @min-[52rem]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @min-[52rem]:gap-8 @min-[32rem]:p-5">
        <div className="flex min-w-0 flex-col gap-4">
          {/* مسیر: حرکت در سمتِ شروع، رسیدن در سمتِ پایان؛ خطِ میانی مدت و وسیله را نشان می‌دهد. */}
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(3rem,0.85fr)_minmax(0,1fr)] items-start gap-2 @min-[32rem]:gap-3">
            <Stop stop={departure} />
            <div aria-hidden className="mt-2 flex min-w-0 flex-col items-center gap-1 text-muted-foreground">
              {duration && <span className="max-w-full text-center text-xs leading-4 text-balance">{duration}</span>}
              <span className="flex w-full items-center gap-1.5">
                <span className="size-1.5 shrink-0 rounded-full border-2 border-primary" />
                <span className="h-0.5 flex-1 rounded-full bg-primary" />
                {icon && <span className="shrink-0 text-primary [&>svg]:size-4">{icon}</span>}
                <span className="h-0.5 flex-1 rounded-full bg-primary" />
                <span className="size-1.5 shrink-0 rounded-full bg-primary" />
              </span>
            </div>
            <Stop stop={arrival} nextDay={arrival.nextDay} end />
            {duration && <span className="sr-only">مدتِ سفر {duration}</span>}
          </div>
          {(logo || operator) && (
            <div className="flex min-w-0 items-center gap-3">
              {logo}
              {operator && <span className="min-w-0 break-words font-medium">{operator}</span>}
            </div>
          )}
        </div>

        {(details || tags) && (
          <div className="flex min-w-0 flex-col gap-3 border-t pt-4 @min-[52rem]:border-t-0 @min-[52rem]:border-s @min-[52rem]:ps-8 @min-[52rem]:pt-0">
            {details && <ul className="flex flex-col gap-2">{details}</ul>}
            {tags && <div className="flex flex-wrap gap-2">{tags}</div>}
          </div>
        )}
      </div>

      {hasFooter && (
        <div data-slot="ticket-card-footer" className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t p-4 @min-[32rem]:p-5">
          {!soldOut && seatsLeft !== undefined && (
            <span className={cn("text-sm", low ? "font-medium text-destructive" : "text-muted-foreground")}>
              {seatsLeft === 0 ? "بدونِ صندلیِ خالی" : `${toFaDigits(seatsLeft)} صندلیِ خالی`}
            </span>
          )}
          {soldOut && <span className="text-sm text-muted-foreground">صندلیِ خالی ندارد</span>}
          <div className="flex min-w-0 w-full flex-col items-stretch gap-3 @min-[30rem]:ms-auto @min-[30rem]:w-auto @min-[30rem]:flex-row @min-[30rem]:items-center @min-[30rem]:justify-end @min-[30rem]:gap-4">
            {!soldOut && price !== undefined && (
              <div className="flex flex-col gap-0.5 @min-[30rem]:items-end @min-[30rem]:text-end">
                <span className="text-xs text-muted-foreground">{priceLabel}</span>
                <span className="flex items-baseline gap-2">
                  {originalPrice && <s className="text-sm text-muted-foreground">{originalPrice}</s>}
                  <span className="text-lg font-bold tabular-nums">{price}</span>
                </span>
              </div>
            )}
            {action && <div className="w-full @min-[30rem]:w-auto [&>button]:w-full @min-[30rem]:[&>button]:w-auto">{action}</div>}
          </div>
        </div>
      )}
    </article>
  )
}

function Stop({ stop, nextDay, end }: { stop: TicketStop; nextDay?: boolean; end?: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", end && "items-end text-end")}>
      <span className="flex max-w-full items-start gap-1">
        <time dateTime={stop.dateTime} dir="ltr" className="text-xl leading-none font-black whitespace-nowrap tabular-nums @min-[32rem]:text-2xl">
          {toFaDigits(stop.time)}
        </time>
        {nextDay && (
          <span className="text-xs font-bold text-destructive" title="روزِ بعد">
            <span aria-hidden>+۱</span>
            <span className="sr-only">روزِ بعد</span>
          </span>
        )}
      </span>
      <span className="max-w-full break-words text-sm text-muted-foreground">{stop.place}</span>
    </div>
  )
}

/** ردیفِ جزئیات با آیکونِ کوچک، مثلاً تاریخ یا «رجا / شمارهٔ قطار ۳۷۰». */
function TicketCardDetail({ icon, className, children, ...props }: React.ComponentProps<"li"> & { icon?: React.ReactNode }) {
  return (
    <li data-slot="ticket-card-detail" className={cn("flex items-center gap-2 text-sm", className)} {...props}>
      {icon && <span aria-hidden className="shrink-0 text-muted-foreground [&>svg]:size-4">{icon}</span>}
      <span className="min-w-0 break-words">{children}</span>
    </li>
  )
}

export { TicketCard, TicketCardDetail, type TicketCardProps, type TicketStop }
