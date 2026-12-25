import Link from "next/link"

import { LockIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { ControlSizeProvider } from "@/components/ui/control-size"
import { EmptyState, EmptyStateActions, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"

export function SessionLoading() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-4 pt-6" role="status" aria-label="در حال آماده کردن تمرین">
      <Skeleton className="h-3 rounded-full" />
      <Skeleton className="h-7 w-40 rounded-lg" />
      <Skeleton className="h-72 rounded-xl" />
    </div>
  )
}

export function SessionNotice({ title, text, href = "/", action = "برگشت به نقشه" }: { title: string; text: string; href?: string; action?: string }) {
  return (
    <ControlSizeProvider size="xl" asChild>
      <main className="flex min-h-dvh items-center justify-center p-4">
        <EmptyState>
          <EmptyStateIcon><LockIcon /></EmptyStateIcon>
          <EmptyStateTitle>{title}</EmptyStateTitle>
          <EmptyStateDescription>{text}</EmptyStateDescription>
          <EmptyStateActions>
            <Button asChild color="primary"><Link href={href}>{action}</Link></Button>
          </EmptyStateActions>
        </EmptyState>
      </main>
    </ControlSizeProvider>
  )
}
