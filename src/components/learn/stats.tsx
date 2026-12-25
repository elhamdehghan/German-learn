import type { ReactNode } from "react"

/** Three or four figures side by side; Dig's StatStrip stacks them on a phone, which is too tall here. */
export function Stats({ items, label }: { items: { label: string; value: string; icon: ReactNode }[]; label: string }) {
  return (
    <dl aria-label={label} className="grid auto-cols-fr grid-flow-col divide-x divide-border-subtle rounded-xl border border-border bg-card py-4 rtl:divide-x-reverse">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col items-center gap-1 px-2 text-center">
          <dt className="order-2 text-xs text-muted-foreground">{item.label}</dt>
          <dd className="flex items-center gap-1.5 text-xl font-bold tabular-nums [&>svg]:size-5 [&>svg]:text-primary">
            {item.icon}
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
