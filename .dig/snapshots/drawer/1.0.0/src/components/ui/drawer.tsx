"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogClose as DrawerClose,
  DialogContext,
  DialogDescription as DrawerDescription,
  DialogPortal as DrawerPortal,
  DialogTitle as DrawerTitle,
  DialogTrigger as DrawerTrigger,
} from "@/components/ui/dialog"
import { usePresence } from "@/lib/primitives/use-presence"
import { useFocusTrap } from "@/lib/primitives/use-focus-trap"
import { useDismissableLayer } from "@/lib/primitives/use-dismissable-layer"
import { useScrollLock } from "@/lib/primitives/use-scroll-lock"

type DrawerDirection = "top" | "bottom" | "left" | "right"

type DrawerContextValue = {
  direction: DrawerDirection
  dismissible: boolean
}
const DrawerContext = React.createContext<DrawerContextValue>({
  direction: "bottom",
  dismissible: true,
})

function Drawer({
  direction = "bottom",
  dismissible = true,
  children,
  ...props
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children?: React.ReactNode
  direction?: DrawerDirection
  /** با false کشیدن و کلیک بیرون کشو را نمی‌بندد؛ فقط دکمه‌ها. */
  dismissible?: boolean
}) {
  const context = React.useMemo<DrawerContextValue>(
    () => ({ direction, dismissible }),
    [direction, dismissible]
  )

  return (
    <Dialog {...props}>
      <DrawerContext.Provider value={context}>
        {children}
      </DrawerContext.Provider>
    </Dialog>
  )
}

function DrawerOverlay({ className, ...props }: React.ComponentProps<"div">) {
  const context = React.useContext(DialogContext)
  const { shouldRender, ref } = usePresence(Boolean(context?.open))

  if (!shouldRender) return null

  return (
    <div
      ref={ref as React.Ref<HTMLDivElement>}
      data-slot="drawer-overlay"
      data-state={context?.open ? "open" : "closed"}
      className={cn(
        "fixed inset-0 z-(--z-overlay) bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=open]:fade-in-0",
        className
      )}
      {...props}
    />
  )
}

function DrawerContent({
  className,
  children,
  handle = true,
  handleClassName,
  ...props
}: React.ComponentProps<"div"> & {
  /**
   * دستگیرهٔ کشیدن در بالای کشوی پایین. false برای برگه‌های تمام‌صفحه که
   * سرصفحهٔ خودشان را دارند (مثل «انتخاب شهر» با دکمهٔ بستن).
   */
  handle?: boolean
  /** کلاسِ دستگیره (اندازه و رنگ)، بدون انتخاب‌گرِ عمیق روی فرزندِ اول. */
  handleClassName?: string
}) {
  const context = React.useContext(DialogContext)
  const { direction, dismissible } = React.useContext(DrawerContext)
  const { shouldRender, ref: presenceRef } = usePresence(
    Boolean(context?.open)
  )
  const contentRef = React.useRef<HTMLDivElement>(null)

  useFocusTrap(contentRef, Boolean(context?.open))
  // shouldRender نه context.open: وگرنه با شروع بسته‌شدن، اسکرول همون لحظه
  // باز می‌شود و پس‌زمینه وسط انیمیشنِ خروج می‌پرد؛ باید تا پایان واقعی
  // انیمیشن (که usePresence می‌پاید) قفل بماند.
  useScrollLock(shouldRender)
  useDismissableLayer({
    ref: contentRef,
    enabled: Boolean(context?.open),
    onDismiss: () => context?.setOpen(false),
    dismissOnOutsideClick: dismissible,
    dismissOnEscape: dismissible,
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
    <DrawerPortal>
      <DrawerOverlay />
      <div
        ref={setRefs}
        role="dialog"
        aria-modal="true"
        aria-labelledby={context?.titleId}
        aria-describedby={context?.descriptionId}
        tabIndex={-1}
        data-slot="drawer-content"
        data-state={context?.open ? "open" : "closed"}
        className={cn(
          "group/drawer-content fixed z-(--z-overlay) flex h-auto flex-col gap-4 bg-background shadow-overlay transition ease-in-out data-[state=closed]:duration-300 data-[state=closed]:animate-out data-[state=open]:duration-500 data-[state=open]:animate-in",
          direction === "top" &&
            "inset-x-0 top-0 mb-24 max-h-[80vh] rounded-b-lg border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
          direction === "bottom" &&
            "inset-x-0 bottom-0 mt-24 max-h-[80vh] rounded-t-lg border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
          direction === "right" &&
            "inset-y-0 right-0 w-3/4 border-l sm:max-w-sm data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right",
          direction === "left" &&
            "inset-y-0 left-0 w-3/4 border-r sm:max-w-sm data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left",
          className
        )}
        {...props}
      >
        {/* دستگیرهٔ کشیدن فقط برای کشوی پایین معنا دارد. */}
        {direction === "bottom" && handle && (
          <div
            data-slot="drawer-handle"
            aria-hidden="true"
            className={cn(
              // دستگیره نشانه است نه محتوا: باریک و کوتاه (۴×۴۰) تا از عنوان
              // کشو سنگین‌تر دیده نشود؛ رنگ حاشیه به‌جای muted تا با وجود
              // باریکی روی زمینهٔ کشو دیده شود.
              "mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-border",
              handleClassName
            )}
          />
        )}
        {children}
      </div>
    </DrawerPortal>
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        "flex flex-col gap-1.5 p-4 text-center md:gap-2 md:text-start",
        className
      )}
      {...props}
    />
  )
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
}
