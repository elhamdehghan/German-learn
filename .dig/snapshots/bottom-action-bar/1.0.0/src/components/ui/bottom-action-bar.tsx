import * as React from "react"

import { cn } from "@/lib/utils"
import { ControlSizeProvider } from "@/components/ui/control-size"

/**
 * نوارِ اقدامِ پایینِ صفحه در گوشی: خلاصهٔ مبلغ یا انتخاب و دکمهٔ اصلی در دسترسِ شست (افزودن به سبد، ادامه،
 * پرداخت). چسبان به پایین، با حاشیهٔ بالا و فاصله از ناحیهٔ امنِ پایینِ آیفون. در دسکتاپ معمولاً همین اقدام در
 * ستونِ کنار است، پس با hideFrom از آن عرض به بعد پنهان می‌شود؛ none یعنی همیشه دیده شود (اپِ موبایل).
 */
type BottomActionBarProps = React.ComponentProps<"div"> & {
  /** از این عرض به بالا پنهان؛ پیش‌فرض lg. */
  hideFrom?: "sm" | "md" | "lg" | "none"
}

const HIDE = { sm: "sm:hidden", md: "md:hidden", lg: "lg:hidden", none: "" } as const

function BottomActionBar({ className, hideFrom = "lg", ...props }: BottomActionBarProps) {
  return (
    <ControlSizeProvider size="xl" asChild>
    <div
      data-slot="bottom-action-bar"
      className={cn(
        "sticky bottom-0 z-20 flex items-center gap-3 border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] [&>[data-slot=button]]:min-w-32 [&>[data-slot=button]]:flex-1 sm:[&>[data-slot=button]]:flex-none",
        HIDE[hideFrom],
        className
      )}
      {...props}
    />
    </ControlSizeProvider>
  )
}

/** خلاصهٔ کنارِ دکمه: برچسبِ کوچک («قابلِ پرداخت»، «۲ عدد») و مقدارِ پررنگ. */
function BottomActionBarSummary({ className, label, value, ...props }: Omit<React.ComponentProps<"div">, "children"> & { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div data-slot="bottom-action-bar-summary" className={cn("flex min-w-0 shrink-0 flex-col", className)} {...props}>
      <span className="flex items-center gap-1 truncate text-xs text-muted-foreground [&>svg]:size-3.5 [&>svg]:shrink-0">{label}</span>
      <span className="truncate font-bold tabular-nums">{value}</span>
    </div>
  )
}

export { BottomActionBar, BottomActionBarSummary, type BottomActionBarProps }
