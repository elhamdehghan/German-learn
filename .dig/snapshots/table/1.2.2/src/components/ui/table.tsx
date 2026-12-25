"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { useControllableState } from "@/lib/primitives/use-controllable-state"
import { Checkbox } from "@/components/ui/checkbox"
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ChevronsUpDownIcon,
  LoaderIcon,
} from "@/components/icons"

type TableColor =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "info"
type TableSize = "default" | "compact"
type SelectionMode = "none" | "single" | "multiple"
type SortDirection = "ascending" | "descending"
type SortDescriptor = { column: string; direction: SortDirection }
type Align = "start" | "center" | "end"

type TableContextValue = {
  size: TableSize
  selectionMode: SelectionMode
  isSelected: (key: string) => boolean
  toggleKey: (key: string, disabled?: boolean) => void
  registerRow: (key: string, disabled: boolean) => () => void
  selectAllState: "none" | "some" | "all"
  toggleAll: () => void
  hasSelectableRows: boolean
  sortDescriptor?: SortDescriptor
  toggleSort: (column: string) => void
}

const TableContext = React.createContext<TableContextValue>({
  size: "default",
  selectionMode: "none",
  isSelected: () => false,
  toggleKey: () => {},
  registerRow: () => () => {},
  selectAllState: "none",
  toggleAll: () => {},
  hasSelectableRows: false,
  sortDescriptor: undefined,
  toggleSort: () => {},
})

const RowContext = React.createContext<{ value?: string; disabled: boolean }>({
  disabled: false,
})

/**
 * کدام لبهٔ افقیِ جدول هنوز محتوای پنهان دارد، برای نوارهای گرادیانتِ
 * لبه (globals.css؛ [data-slot="table-edge-fade"]). با اسکرول واقعی
 * محاسبه می‌شود، نه فقط یک‌بار در mount، چون هر دو لبه می‌توانند هم‌زمان
 * محتوای پنهان داشته باشند (وسطِ اسکرول) و باید هر دو گرادیانت با هم
 * دیده شوند، نه فقط یکی. جهتِ RTL را با scrollLeft منفیِ استانداردِ
 * مرورگرهای امروزی (نه یک مدلِ legacy دیگر) حساب می‌کند.
 */
/**
 * رنگِ پس‌زمینهٔ واقعاً دیده‌شده پشتِ el را برمی‌گرداند: از خودش به بالا
 * می‌رود تا اولین جدِ غیرشفاف. حدس‌زدنِ یک توکنِ ثابت (مثلاً
 * --color-background) کار نمی‌کند چون جدول ممکن است داخلِ هر سطحی
 * بنشیند (کارت، سایدبار، بک‌گراندِ صفحه)؛ نمونهٔ مستندات خودِ همین پروژه
 * روی bg-sidebar است، نه background. بدونِ این خواندنِ واقعی، رنگِ محوکننده
 * با پسِ‌زمینهٔ واقعی جور درنمی‌آید و به‌جای یک فِیدِ نرم، یک تکه‌ی متمایز
 * و لب‌پَر دیده می‌شود.
 */
function getEffectiveBackground(el: HTMLElement): string {
  let node: HTMLElement | null = el
  while (node) {
    const bg = getComputedStyle(node).backgroundColor
    if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
      return bg
    }
    node = node.parentElement
  }
  return getComputedStyle(document.documentElement).backgroundColor
}

function useTableEdgeOverflow() {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [edge, setEdge] = React.useState({ start: false, end: false })

  React.useEffect(() => {
    const el = containerRef.current
    if (!el) return

    // شعاع گردیِ خودِ table (اگر مصرف‌کننده rounded-* گذاشته باشد) و رنگِ
    // پس‌زمینهٔ واقعیِ پشتِ جدول را از رندرِ واقعی می‌خوانیم، نه یک CSS
    // custom property که مصرف‌کننده باید جدا تنظیم کند: className‌ی که
    // روی <Table> می‌دهند می‌نشیند روی خودِ <table> (فرزندِ این div)، و
    // متغیرهای CSS از فرزند به خواهر/برادر (نوارهای فِیدِ لبه) سرایت
    // نمی‌کنند؛ اینجا حساب‌شده و به‌عنوان استایلِ inline روی همین
    // container (پدرِ مشترک) گذاشته می‌شود تا نوارها هم ببینندش. فقط در
    // mount/resize اجرا می‌شود، نه هر بار اسکرول — بالارفتن از DOM هر
    // فریمِ اسکرول بی‌مورد گران است و این مقادیر با اسکرول عوض نمی‌شوند.
    // متغیرها روی ظرفِ بیرونی (table-container) می‌نشینند که پدرِ نوارهای لبه است؛
    // el خودِ ناحیهٔ اسکرول است و نوارها خواهرِ آن‌اند، نه فرزندش.
    const host = (el.parentElement as HTMLElement | null) ?? el
    const updateStaticVars = () => {
      const tableEl = el.firstElementChild as HTMLElement | null
      if (tableEl) {
        host.style.setProperty(
          "--table-radius",
          getComputedStyle(tableEl).borderStartStartRadius
        )
      }
      host.style.setProperty("--table-shadow-bg", getEffectiveBackground(host))
    }

    const updateOverflow = () => {
      const maxScroll = el.scrollWidth - el.clientWidth
      if (maxScroll <= 1) {
        setEdge({ start: false, end: false })
        return
      }
      const isRtl = getComputedStyle(el).direction === "rtl"
      const scrollLeft = el.scrollLeft
      setEdge(
        isRtl
          ? { start: scrollLeft < -1, end: scrollLeft > -(maxScroll - 1) }
          : { start: scrollLeft > 1, end: scrollLeft < maxScroll - 1 }
      )
    }

    updateStaticVars()
    updateOverflow()
    el.addEventListener("scroll", updateOverflow, { passive: true })
    const observer = new ResizeObserver(() => {
      updateStaticVars()
      updateOverflow()
    })
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)

    return () => {
      el.removeEventListener("scroll", updateOverflow)
      observer.disconnect()
    }
  }, [])

  return { containerRef, edge }
}

// --table-accent نوارِ لبهٔ شروعِ سطرِ انتخاب‌شده است؛ پیش‌فرض هم‌رنگِ چک‌باکس
// (primary) با همان خاکستری‌آبیِ muted که سرستون و hover از آن ساخته شده‌اند
// (hover کم‌رنگ‌ترِ همان)، تا انتخاب هم با رنگ و هم با نوار دیده شود.
const colorVars: Record<TableColor, string> = {
  default:
    "[--table-selected:var(--muted)] [--table-selected-foreground:var(--foreground)] [--table-accent:var(--primary)]",
  primary:
    "[--table-selected:var(--primary-subtle)] [--table-selected-foreground:var(--primary-subtle-foreground)] [--table-accent:var(--primary)]",
  success:
    "[--table-selected:var(--success-subtle)] [--table-selected-foreground:var(--success-subtle-foreground)] [--table-accent:var(--success)]",
  warning:
    "[--table-selected:var(--warning-subtle)] [--table-selected-foreground:var(--warning-subtle-foreground)] [--table-accent:var(--warning)]",
  destructive:
    "[--table-selected:var(--destructive-subtle)] [--table-selected-foreground:var(--destructive-subtle-foreground)] [--table-accent:var(--destructive)]",
  info: "[--table-selected:var(--info-subtle)] [--table-selected-foreground:var(--info-subtle-foreground)] [--table-accent:var(--info)]",
}

type TableProps = Omit<React.ComponentProps<"table">, "color"> & {
  /** رنگ برجسته‌سازی سطرهای انتخاب‌شده. */
  color?: TableColor
  /** card جدول را در قابِ گرد با حاشیه می‌گذارد (بدونِ ظرفِ جدا در صفحه). */
  variant?: "plain" | "card"
  /**
   * fixed عرضِ ستون‌ها را از سرستون (className="w-…") می‌گیرد نه از محتوا؛
   * با مرتب‌سازی، فیلتر و صفحه‌بندی ستون‌ها پرش نمی‌کنند. برای جدولِ تعاملی
   * fixed را ترجیح دهید و به هر سرستون عرض بدهید.
   */
  layout?: "auto" | "fixed"
  /** تراکم سطرها؛ compact فاصلهٔ عمودی سلول‌ها را کم می‌کند. */
  size?: TableSize
  /**
   * زیرِ عرضِ md هر سطر یک کارت می‌شود: سرستون‌ها پنهان، هر سلول یک ردیفِ «برچسب: مقدار» با
   * برچسبِ همان سرستون (خودکار؛ با label روی TableCell عوض می‌شود). اولین سلول تیترِ کارت است.
   * برای جدول‌هایی که در موبایل جز با اسکرولِ افقی دیده نمی‌شوند.
   */
  stackOnMobile?: boolean
  /** حالت انتخاب سطر؛ none یعنی جدول فقط نمایشی است. */
  selectionMode?: SelectionMode
  selectedKeys?: Set<string>
  defaultSelectedKeys?: Set<string>
  onSelectionChange?: (keys: Set<string>) => void
  /** اگر true باشد، همیشه حداقل یک سطر انتخاب‌شده باقی می‌ماند. */
  disallowEmptySelection?: boolean
  sortDescriptor?: SortDescriptor
  defaultSortDescriptor?: SortDescriptor
  onSortChange?: (descriptor: SortDescriptor) => void
}

function Table({
  className,
  variant = "plain",
  layout = "auto",
  color = "default",
  size = "default",
  selectionMode = "none",
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  disallowEmptySelection = false,
  sortDescriptor,
  defaultSortDescriptor,
  onSortChange,
  stackOnMobile = false,
  ...props
}: TableProps) {
  const [selected, setSelected] = useControllableState<Set<string>>({
    value: selectedKeys,
    defaultValue: defaultSelectedKeys ?? new Set(),
    onChange: onSelectionChange,
  })
  const [sort, setSort] = useControllableState<SortDescriptor | undefined>({
    value: sortDescriptor,
    defaultValue: defaultSortDescriptor,
    onChange: (value) => {
      if (value) onSortChange?.(value)
    },
  })
  const [registry, setRegistry] = React.useState<Map<string, boolean>>(
    () => new Map()
  )

  const registerRow = React.useCallback((key: string, disabled: boolean) => {
    setRegistry((prev) => {
      const next = new Map(prev)
      next.set(key, disabled)
      return next
    })
    return () => {
      setRegistry((prev) => {
        if (!prev.has(key)) return prev
        const next = new Map(prev)
        next.delete(key)
        return next
      })
    }
  }, [])

  const toggleKey = React.useCallback(
    (key: string, disabled?: boolean) => {
      if (disabled) return
      const next = new Set(selected)
      if (selectionMode === "single") {
        if (next.has(key)) {
          if (disallowEmptySelection) return
          next.clear()
        } else {
          next.clear()
          next.add(key)
        }
      } else if (selectionMode === "multiple") {
        if (next.has(key)) {
          if (disallowEmptySelection && next.size === 1) return
          next.delete(key)
        } else {
          next.add(key)
        }
      } else {
        return
      }
      setSelected(next)
    },
    [selected, selectionMode, disallowEmptySelection, setSelected]
  )

  const selectableKeys = React.useMemo(
    () =>
      Array.from(registry.entries())
        .filter(([, disabled]) => !disabled)
        .map(([key]) => key),
    [registry]
  )

  const toggleAll = React.useCallback(() => {
    const allSelected =
      selectableKeys.length > 0 &&
      selectableKeys.every((key) => selected.has(key))
    if (allSelected) {
      if (disallowEmptySelection) return
      setSelected(new Set())
    } else {
      setSelected(new Set(selectableKeys))
    }
  }, [selectableKeys, selected, disallowEmptySelection, setSelected])

  const selectAllState = React.useMemo<"none" | "some" | "all">(() => {
    if (selectableKeys.length === 0) return "none"
    const selectedCount = selectableKeys.filter((key) =>
      selected.has(key)
    ).length
    if (selectedCount === 0) return "none"
    return selectedCount === selectableKeys.length ? "all" : "some"
  }, [selectableKeys, selected])

  const toggleSort = React.useCallback(
    (column: string) => {
      setSort(
        sort?.column === column
          ? {
              column,
              direction:
                sort.direction === "ascending" ? "descending" : "ascending",
            }
          : { column, direction: "ascending" }
      )
    },
    [sort, setSort]
  )

  const contextValue = React.useMemo<TableContextValue>(
    () => ({
      size,
      selectionMode,
      isSelected: (key) => selected.has(key),
      toggleKey,
      registerRow,
      selectAllState,
      toggleAll,
      hasSelectableRows: selectableKeys.length > 0,
      sortDescriptor: sort,
      toggleSort,
    }),
    [
      size,
      selectionMode,
      selected,
      toggleKey,
      registerRow,
      selectAllState,
      toggleAll,
      selectableKeys,
      sort,
      toggleSort,
    ]
  )

  const { containerRef, edge } = useTableEdgeOverflow()

  // برچسبِ خودکارِ سلول‌ها در حالتِ کارتیِ موبایل: متنِ سرستونِ هم‌شماره، مگر سلول label داشته باشد.
  React.useEffect(() => {
    if (!stackOnMobile) return
    const tableEl = containerRef.current?.querySelector("table")
    if (!tableEl) return
    const heads = Array.from(tableEl.querySelectorAll("thead tr:first-child > th")).map((th) => th.textContent?.trim() ?? "")
    for (const row of Array.from(tableEl.querySelectorAll("tbody > tr"))) {
      Array.from(row.children).forEach((cell, index) => {
        const el = cell as HTMLElement
        if (!el.dataset.labelFixed && heads[index]) el.dataset.label = heads[index]
      })
    }
  })

  return (
    <TableContext.Provider value={contextValue}>
      {/*
        نوارهای لبه بیرونِ ناحیهٔ اسکرول‌اند: اگر داخلِ همان div اسکرول‌خور بودند
        (position: absolute)، همراهِ محتوا جابه‌جا می‌شدند و با اسکرولِ افقی یک
        خطِ عمودی وسطِ جدول و روی متنِ ستون‌ها می‌ماند.
      */}
      <div
        data-slot="table-container"
        data-overflow-start={edge.start || undefined}
        data-overflow-end={edge.end || undefined}
        className={cn(
          "relative w-full",
          variant === "card" && "overflow-hidden rounded-xl border border-border bg-card shadow-card",
          colorVars[color]
        )}
      >
        <div
          ref={containerRef}
          data-slot="table-scroll"
          className="w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <table
            data-slot="table"
            data-size={size}
            data-stack={stackOnMobile || undefined}
            className={cn("w-full caption-bottom text-sm", layout === "fixed" && "table-fixed", className)}
            {...props}
          />
        </div>
        <span aria-hidden="true" data-slot="table-edge-fade" data-side="start" />
        <span aria-hidden="true" data-slot="table-edge-fade" data-side="end" />
      </div>
    </TableContext.Provider>
  )
}

type TableHeaderProps = React.ComponentProps<"thead"> & {
  /** سرستون را هنگام اسکرول عمودی، بالای جدول ثابت نگه می‌دارد. */
  sticky?: boolean
}

function TableHeader({ className, sticky = false, ...props }: TableHeaderProps) {
  return (
    <thead
      data-slot="table-header"
      data-sticky={sticky || undefined}
      className={cn(
        // سرستونِ خاکستری سطرِ داده را از برچسب جدا می‌کند؛ hover سطرها روشن‌تر از آن است.
        "bg-muted [&_tr]:border-b [&_tr]:hover:bg-transparent",
        // چک‌باکسِ خالیِ سرستون هم‌رنگِ خودِ سرستون؛ زمینهٔ background در تمِ تیره پر به نظر می‌رسید.
        "[&_[data-slot=checkbox][data-state=unchecked]]:bg-muted",
        sticky && "sticky top-0 z-(--z-sticky)",
        className
      )}
      {...props}
    />
  )
}

type TableBodyProps = React.ComponentProps<"tbody"> & {
  /** سطرهای فرد را با پس‌زمینهٔ خاکستری، رج‌به‌رج نشان می‌دهد. */
  striped?: boolean
}

function TableBody({ className, striped = false, ...props }: TableBodyProps) {
  return (
    <tbody
      data-slot="table-body"
      data-striped={striped || undefined}
      className={cn("group/tbody [&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

type TableRowProps = React.ComponentProps<"tr"> & {
  /** کلید یکتای سطر؛ فقط با دادن این پراپ، سطر قابل‌انتخاب می‌شود. */
  value?: string
  /** سطر را از انتخاب و کلیک خارج می‌کند (نه پنهان). */
  disabled?: boolean
}

function TableRow({
  className,
  value,
  disabled = false,
  onClick,
  onKeyDown,
  ...props
}: TableRowProps) {
  const table = React.useContext(TableContext)
  const selectable = table.selectionMode !== "none" && value !== undefined
  const selected = value !== undefined && table.isSelected(value)

  React.useEffect(() => {
    if (value === undefined) return
    return table.registerRow(value, disabled)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, disabled, table.registerRow])

  const rowContextValue = React.useMemo(() => ({ value, disabled }), [value, disabled])

  return (
    <RowContext.Provider value={rowContextValue}>
      <tr
        data-slot="table-row"
        data-state={selected ? "selected" : undefined}
        data-disabled={disabled || undefined}
        aria-selected={selectable ? selected : undefined}
        tabIndex={selectable && !disabled ? 0 : undefined}
        onClick={(event) => {
          onClick?.(event)
          if (event.defaultPrevented || !selectable || disabled) return
          const target = event.target as HTMLElement
          if (target.closest('[data-slot="checkbox"]')) return
          table.toggleKey(value!, disabled)
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          // فقط وقتی خودِ سطر فوکوس دارد، نه وقتی کلید داخل یک دکمه/لینکِ
          // داخل سلول زده شده و به بالا bubble کرده (آن‌ها رفتار کیبورد
          // خودشان را دارند).
          if (
            event.defaultPrevented ||
            !selectable ||
            disabled ||
            event.target !== event.currentTarget
          )
            return
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault()
            table.toggleKey(value!, disabled)
          }
        }}
        className={cn(
          "group/row border-b transition-colors outline-none",
          "group-data-[striped=true]/tbody:odd:bg-muted",
          "hover:bg-[color-mix(in_oklab,var(--muted)_55%,var(--background))]",
          selectable && "cursor-pointer",
          selectable &&
            "focus-visible:relative focus-visible:z-20 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
          "data-[disabled=true]:pointer-events-none data-[disabled=true]:text-placeholder",
          "data-[state=selected]:bg-(color:--table-selected)! data-[state=selected]:text-(color:--table-selected-foreground)!",
          className
        )}
        {...props}
      />
    </RowContext.Provider>
  )
}

type Pin = "start" | "end"

/**
 * ستون چسبان هنگام اسکرول افقی. پس‌زمینه‌اش نباید شفاف بماند وگرنه محتوای
 * ستون‌های زیرِ آن هنگام اسکرول از پشتش رد می‌شود؛ برای همین به‌جای رنگ
 * ثابت، همان کلاس‌های حالتِ TableRow (hover/راه‌راه/انتخاب) را دوباره
 * روی گروهِ row تعریف می‌کند تا هم‌رنگِ لحظه‌ایِ باقیِ سطر بماند، با یک
 * رنگِ پیش‌فرضِ --table-shadow-bg برای سطرهای معمولی. خط جداکننده
 * (border-e/s) همیشه در لبهٔ فیزیکیِ درستِ pin می‌ماند، چه صفحه RTL باشد
 * چه LTR.
 */
function pinClasses(pin?: Pin) {
  if (!pin) return undefined
  return cn(
    "sticky z-10 bg-(color:--table-shadow-bg)",
    "group-hover/row:bg-[color-mix(in_oklab,var(--muted)_55%,var(--background))]",
    "group-data-[striped=true]/tbody:group-odd/row:bg-muted",
    "group-data-[state=selected]/row:bg-(color:--table-selected)! group-data-[state=selected]/row:text-(color:--table-selected-foreground)!",
    pin === "start" && "start-0 border-e",
    pin === "end" && "end-0 border-s"
  )
}

type TableHeadProps = Omit<React.ComponentProps<"th">, "align"> & {
  /** این ستون را قابل‌مرتب‌سازی می‌کند؛ مقدار، کلید مرتب‌سازی همین ستون است. */
  sortKey?: string
  align?: Align
  /** این ستون را هنگام اسکرول افقی، چسبان به لبهٔ شروع/پایان جدول نگه می‌دارد. */
  pin?: Pin
}

function TableHead({
  className,
  sortKey,
  align,
  pin,
  children,
  onClick,
  ...props
}: TableHeadProps) {
  const table = React.useContext(TableContext)
  const sortable = sortKey !== undefined
  const active = sortable && table.sortDescriptor?.column === sortKey
  const direction = active ? table.sortDescriptor?.direction : undefined

  return (
    <th
      data-slot="table-head"
      data-pin={pin}
      aria-sort={
        sortable ? (active ? direction : "none") : undefined
      }
      onClick={(event) => {
        onClick?.(event)
        if (sortable) table.toggleSort(sortKey!)
      }}
      className={cn(
        "text-start align-middle text-xs font-medium whitespace-nowrap text-muted-foreground first:ps-4 last:pe-4 [&:has([role=checkbox])]:pe-0",
        table.size === "compact" ? "h-8 px-2" : "h-11 px-3",
        align === "center" && "text-center",
        align === "end" && "text-end",
        sortable && "cursor-pointer select-none hover:text-foreground/80",
        pinClasses(pin),
        className
      )}
      {...props}
    >
      {sortable ? (
        <span className="inline-flex items-center gap-1">
          {children}
          {active ? (
            direction === "ascending" ? (
              <ChevronUpIcon className="size-3.5 shrink-0 text-foreground" />
            ) : (
              <ChevronDownIcon className="size-3.5 shrink-0 text-foreground" />
            )
          ) : (
            <ChevronsUpDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
          )}
        </span>
      ) : (
        children
      )}
    </th>
  )
}

type TableCellProps = Omit<React.ComponentProps<"td">, "align"> & {
  align?: Align
  /** این سلول را هنگام اسکرول افقی، چسبان به لبهٔ شروع/پایان جدول نگه می‌دارد. */
  pin?: Pin
  /** برچسبِ این سلول در حالتِ کارتیِ موبایل (stackOnMobile)؛ نبودش یعنی متنِ سرستون. "" یعنی بی‌برچسب. */
  label?: string
}

function TableCell({ className, align, pin, label, ...props }: TableCellProps) {
  const table = React.useContext(TableContext)
  return (
    <td
      data-slot="table-cell"
      data-pin={pin}
      data-label={label}
      data-label-fixed={label !== undefined ? "" : undefined}
      className={cn(
        "align-middle whitespace-nowrap first:ps-4 last:pe-4 [&:has([role=checkbox])]:pe-0",
        // نوارِ ۳ پیکسلی در لبهٔ شروعِ سطرِ انتخاب‌شده (inset shadow روی اولین سلول).
        "group-data-[state=selected]/row:first:shadow-[inset_-3px_0_0_var(--table-accent)] ltr:group-data-[state=selected]/row:first:shadow-[inset_3px_0_0_var(--table-accent)]",
        table.size === "compact" ? "py-1.5 px-2" : "px-3 py-3.5",
        align === "center" && "text-center",
        align === "end" && "text-end",
        pinClasses(pin),
        className
      )}
      {...props}
    />
  )
}

/**
 * محتوای دوخطیِ سلول: خطِ اول متنِ اصلی، خطِ دوم کوچک و کم‌رنگ (ایمیل، تاریخ)،
 * با فاصلهٔ ۶ پیکسلی؛ media (آواتار، لوگو) کنارشان.
 */
function TableCellStack({
  className,
  title,
  description,
  media,
  descriptionDir,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  title: React.ReactNode
  description?: React.ReactNode
  media?: React.ReactNode
  /** جهتِ خطِ دوم، مثلاً ltr برای ایمیل؛ هم‌ترازی همچنان با شروعِ سلول می‌ماند. */
  descriptionDir?: "ltr" | "rtl"
}) {
  return (
    <div data-slot="table-cell-stack" className={cn("flex min-w-0 items-center gap-3", className)} {...props}>
      {media}
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="truncate font-medium">{title}</span>
        {description && (
          <span dir={descriptionDir} className="self-start truncate text-xs text-muted-foreground">
            {description}
          </span>
        )}
      </div>
    </div>
  )
}

/** سلول کنار جدول (اولین ستون سطر) با یک چک‌باکسِ متصل به انتخاب همان سطر. */
function TableCheckboxCell({
  className,
  ...props
}: Omit<React.ComponentProps<"td">, "children" | "align">) {
  const table = React.useContext(TableContext)
  const row = React.useContext(RowContext)

  if (row.value === undefined) return null

  return (
    // ستونِ ۴۸ پیکسلی با چک‌باکسِ وسط‌چین؛ هم‌ترازِ چک‌باکسِ سرستون.
    <TableCell className={cn("w-12 px-0 first:ps-0", className)} {...props}>
      <div className="flex justify-center">
        <Checkbox
          checked={table.isSelected(row.value)}
          disabled={row.disabled}
          aria-label="انتخاب ردیف"
          onCheckedChange={() => table.toggleKey(row.value!, row.disabled)}
        />
      </div>
    </TableCell>
  )
}

/** سلول سرستون با چک‌باکسِ «انتخاب همه»؛ در حالت selectionMode="multiple" استفاده می‌شود. */
function TableSelectAllCheckbox({
  className,
  ...props
}: Omit<React.ComponentProps<"th">, "children" | "align">) {
  const table = React.useContext(TableContext)

  return (
    <TableHead className={cn("w-12 px-0 first:ps-0", className)} {...props}>
      <div className="flex justify-center">
      <Checkbox
        checked={
          table.selectAllState === "all"
            ? true
            : table.selectAllState === "some"
              ? "indeterminate"
              : false
        }
        disabled={!table.hasSelectableRows}
        aria-label="انتخاب همهٔ ردیف‌ها"
        onCheckedChange={() => table.toggleAll()}
      />
      </div>
    </TableHead>
  )
}

/** یک سطر تمام‌عرض برای زمانی که TableBody داده‌ای برای نمایش ندارد. */
function TableEmpty({
  className,
  colSpan,
  children,
  ...props
}: React.ComponentProps<"td">) {
  return (
    <tr data-slot="table-empty-row">
      <td
        colSpan={colSpan}
        className={cn(
          "h-32 text-center align-middle text-muted-foreground",
          className
        )}
        {...props}
      >
        {children}
      </td>
    </tr>
  )
}

/** یک سطر تمام‌عرض با نشانگر بارگذاری، برای وقتی TableBody در حال واکشی داده است. */
function TableLoadingRow({
  className,
  colSpan,
  children,
  ...props
}: React.ComponentProps<"td">) {
  return (
    <tr data-slot="table-loading-row">
      <td
        colSpan={colSpan}
        className={cn(
          "h-32 text-center align-middle text-muted-foreground",
          className
        )}
        {...props}
      >
        <span className="inline-flex items-center gap-2">
          <LoaderIcon className="size-4 animate-spin" />
          {children ?? "در حال بارگذاری…"}
        </span>
      </td>
    </tr>
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCellStack,
  TableCheckboxCell,
  TableSelectAllCheckbox,
  TableEmpty,
  TableLoadingRow,
  TableCaption,
  type SortDescriptor,
}
