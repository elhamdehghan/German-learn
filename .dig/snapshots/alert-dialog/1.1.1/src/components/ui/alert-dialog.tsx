"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Slot } from "@/lib/primitives/slot"
import { buttonVariants } from "@/components/ui/button"
import {
  Dialog as AlertDialogRoot,
  DialogClose,
  DialogContext,
  DialogDescription as AlertDialogDescription,
  DialogPortal as AlertDialogPortal,
  DialogTitle as AlertDialogTitle,
  DialogTrigger as AlertDialogTrigger,
} from "@/components/ui/dialog"
import { usePresence } from "@/lib/primitives/use-presence"
import { useFocusTrap } from "@/lib/primitives/use-focus-trap"
import { useDismissableLayer } from "@/lib/primitives/use-dismissable-layer"
import { useScrollLock } from "@/lib/primitives/use-scroll-lock"

function AlertDialog({
  children,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogRoot>, "dismissOnOutsideClick">) {
  return (
    <AlertDialogRoot data-slot="alert-dialog" dismissOnOutsideClick={false} {...props}>
      {children}
    </AlertDialogRoot>
  )
}

function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const context = React.useContext(DialogContext)
  const { shouldRender, ref } = usePresence(Boolean(context?.open))

  if (!shouldRender) return null

  return (
    <div
      ref={ref as React.Ref<HTMLDivElement>}
      data-slot="alert-dialog-overlay"
      data-state={context?.open ? "open" : "closed"}
      className={cn(
        "fixed inset-0 z-(--z-overlay) bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=open]:fade-in-0",
        className
      )}
      {...props}
    />
  )
}

/**
 * محور `size` فقط پهنای دیالوگ را عوض می‌کند؛ پیش‌فرض همان sm:max-w-lg قبلی
 * است تا هیچ استفادهٔ موجودی جابه‌جا نشود. فقط روی variant=dialog معنا دارد؛
 * bottom-sheet همیشه تمام‌عرض است، مثل Drawer/Sheet.
 */
const alertDialogSizeVariants = cva("", {
  variants: {
    size: {
      sm: "sm:max-w-sm",
      default: "sm:max-w-lg",
      lg: "sm:max-w-2xl",
    },
  },
  defaultVariants: {
    size: "default",
  },
})

/**
 * variant=dialog همان پاپ‌آپ وسط‌چین همیشگی است. variant=sheet یک کشوی
 * پایین است (مثل Drawer با direction="bottom") — برای تاییدهای مخرب روی
 * موبایل که لمسِ دکمهٔ وسط صفحه دور از انگشت شست است؛ چون AlertDialog با
 * کلیک بیرون بسته نمی‌شود (dismissOnOutsideClick=false در Root)، اینجا
 * دستگیرهٔ کشیدن نمی‌گذاریم — نبودنش با نبودِ ژست swipe-to-dismiss هم‌خوان
 * است، وگرنه قولی می‌داد که عمل نمی‌کند.
 */
const alertDialogContentVariants = cva(
  "fixed z-(--z-overlay) grid w-full gap-8 border bg-background shadow-overlay outline-none",
  {
    variants: {
      variant: {
        dialog:
          "top-[50%] start-[50%] max-w-[calc(100%-2rem)] translate-x-[-50%] rtl:translate-x-[50%] translate-y-[-50%] rounded-2xl p-6 duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        sheet:
          "inset-x-0 bottom-0 max-h-[85vh] rounded-t-lg border-b-0 p-6 pb-8 data-[state=closed]:duration-300 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:duration-500 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom",
      },
    },
    defaultVariants: {
      variant: "dialog",
    },
  }
)

function AlertDialogContent({
  className,
  size,
  variant = "dialog",
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof alertDialogSizeVariants> &
  VariantProps<typeof alertDialogContentVariants>) {
  const context = React.useContext(DialogContext)
  const { shouldRender, ref: presenceRef } = usePresence(
    Boolean(context?.open)
  )
  const contentRef = React.useRef<HTMLDivElement>(null)

  useFocusTrap(contentRef, Boolean(context?.open))
  // shouldRender نه context.open: تا اسکرول وسط انیمیشنِ خروج باز نشود و
  // پس‌زمینه نپرد (usePresence تا پایان واقعیِ انیمیشن true نگهش می‌دارد).
  useScrollLock(shouldRender)
  useDismissableLayer({
    ref: contentRef,
    enabled: Boolean(context?.open),
    onDismiss: () => context?.setOpen(false),
    dismissOnOutsideClick: false,
  })

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      contentRef.current = node
      presenceRef(node)
    },
    [presenceRef]
  )

  if (!shouldRender) return null

  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <div
        ref={setRefs}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={context?.titleId}
        aria-describedby={context?.descriptionId}
        tabIndex={-1}
        data-slot="alert-dialog-content"
        data-variant={variant}
        data-state={context?.open ? "open" : "closed"}
        className={cn(
          alertDialogContentVariants({ variant }),
          variant === "dialog" && alertDialogSizeVariants({ size }),
          className
        )}
        {...props}
      />
    </AlertDialogPortal>
  )
}

/**
 * محور رنگ آیکون؛ همان شش رنگ Alert/Badge برای یکدستی کل سیستم. هر رنگ فقط
 * پس‌زمینهٔ ملایم (`-subtle`) و متن تُن‌کامل خودش را از توکن‌های رنگی می‌گیرد.
 */
const alertDialogIconVariants = cva(
  "mx-auto flex size-10 shrink-0 items-center justify-center rounded-full sm:mx-0 [&_svg]:size-5",
  {
    variants: {
      color: {
        default: "bg-muted text-foreground",
        primary: "bg-primary-subtle text-primary",
        info: "bg-info-subtle text-info",
        success: "bg-success-subtle text-success",
        warning: "bg-warning-subtle text-warning",
        destructive: "bg-destructive-subtle text-destructive",
      },
    },
    defaultVariants: {
      color: "default",
    },
  }
)

type AlertDialogColor = NonNullable<
  VariantProps<typeof alertDialogIconVariants>["color"]
>

const iconStrokeProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const

/** آیکون پیش‌فرض هر رنگ؛ فقط وقتی AlertDialogIcon بدون children صدا زده شود. */
const defaultAlertDialogIcons: Record<
  AlertDialogColor,
  React.ReactElement<{ className?: string }>
> = {
  default: (
    <svg {...iconStrokeProps}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  ),
  primary: (
    <svg {...iconStrokeProps}>
      <path d="m3 11 18-5v12L3 14v-3z" />
      <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
    </svg>
  ),
  info: (
    <svg {...iconStrokeProps}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  ),
  success: (
    <svg {...iconStrokeProps}>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  warning: (
    <svg {...iconStrokeProps}>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  ),
  destructive: (
    <svg {...iconStrokeProps}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  ),
}

/**
 * آیکون وضعیت داخل AlertDialogHeader، قبل از عنوان. بدون children آیکون
 * پیش‌فرض همان رنگ را نشان می‌دهد.
 */
function AlertDialogIcon({
  className,
  color = "default",
  children,
}: {
  className?: string
  color?: AlertDialogColor
  children?: React.ReactElement<{ className?: string }>
}) {
  const icon = children ?? defaultAlertDialogIcons[color]
  return (
    <div
      data-slot="alert-dialog-icon"
      data-color={color}
      aria-hidden="true"
      className={cn(alertDialogIconVariants({ color }), className)}
    >
      {React.cloneElement(icon, {
        className: cn(icon.props.className),
      })}
    </div>
  )
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col gap-4 text-center sm:text-start", className)}
      {...props}
    />
  )
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        // در موبایل هم کنارِ هم و هم‌عرض: تصمیمِ دوگزینه‌ای در یک نگاه، و دکمهٔ اصلی همان جایی که در دسکتاپ است.
        "flex flex-row gap-2 *:flex-1 sm:justify-end sm:*:flex-none",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogAction({
  className,
  variant = "default",
  size = "sm",
  asChild = false,
  onClick,
  ...props
}: React.ComponentProps<"button"> & {
  /** حالت ظاهری دکمهٔ تایید؛ برای عملیات حذف destructive بدهید. */
  variant?: "default" | "destructive"
  /** اندازهٔ دکمه؛ پیش‌فرض sm است چون دکمه‌های alert-dialog کنار عنوان کوچک، نه دکمهٔ اصلی صفحه. */
  size?: "sm" | "default" | "lg"
  asChild?: boolean
}) {
  const context = React.useContext(DialogContext)
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      type="button"
      data-slot="alert-dialog-action"
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        context?.setOpen(false)
      }}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

function AlertDialogCancel({
  className,
  size = "sm",
  ...props
}: React.ComponentProps<"button"> & {
  /** اندازهٔ دکمه؛ پیش‌فرض sm هم‌راستا با AlertDialogAction. */
  size?: "sm" | "default" | "lg"
}) {
  return (
    <DialogClose
      className={cn(buttonVariants({ variant: "outline", size }), className)}
      data-slot="alert-dialog-cancel"
      {...props}
    />
  )
}

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogIcon,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
  type AlertDialogColor,
}
