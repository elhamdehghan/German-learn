"use client"

import * as React from "react"

import { formatNumber } from "@/lib/persian"
import { cn } from "@/lib/utils"

type CountUpProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** عددِ نهایی. */
  value: number
  /** عددِ شروع؛ بزرگ‌تر از value یعنی شمارشِ معکوس. */
  from?: number
  /** مدتِ شمارش به میلی‌ثانیه. */
  duration?: number
  /** تعدادِ رقمِ اعشار. */
  decimals?: number
  /** پیش از عدد در جهتِ خواندن (مثلاً «+»). */
  prefix?: React.ReactNode
  /** پس از عدد در جهتِ خواندن (مثلاً «٪» یا «+»). */
  suffix?: React.ReactNode
}

/**
 * عدد را وقتی به دید می‌آید از from تا value می‌شمارد (با from بزرگ‌تر،
 * معکوس). ارقام فارسی و جداکنندهٔ هزارگان دارد، با prefers-reduced-motion
 * مستقیم عددِ نهایی را نشان می‌دهد و صفحه‌خوان فقط عددِ نهایی را می‌خواند.
 */
function CountUp({ value, from = 0, duration = 1600, decimals = 0, prefix, suffix, className, ...props }: CountUpProps) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const [current, setCurrent] = React.useState(from)

  React.useEffect(() => {
    const node = ref.current
    if (!node) return
    let frame = 0
    // بدونِ حرکت: عددِ نهایی در فریمِ بعد، نه همزمان با effect.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") {
      frame = requestAnimationFrame(() => setCurrent(value))
      return () => cancelAnimationFrame(frame)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration)
          // easeOutCubic: تند شروع می‌شود و آرام روی عددِ نهایی می‌نشیند.
          const eased = 1 - Math.pow(1 - t, 3)
          setCurrent(from + (value - from) * eased)
          if (t < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.4 }
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [value, from, duration])

  const format = (n: number) => formatNumber(Number(n.toFixed(decimals)))

  return (
    <span ref={ref} data-slot="count-up" className={cn("tabular-nums", className)} {...props}>
      <span aria-hidden>
        {prefix}
        {format(current)}
        {suffix}
      </span>
      <span className="sr-only">
        {prefix}
        {format(value)}
        {suffix}
      </span>
    </span>
  )
}

export { CountUp, type CountUpProps }
