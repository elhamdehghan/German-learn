"use client"

import Link from "next/link"

import { CloudUploadIcon, RefreshIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAccount } from "@/lib/learn/account"
import { useNow } from "@/lib/learn/clock"
import { dueWords } from "@/lib/learn/progress"
import { useProgress } from "@/lib/learn/store"
import { formatNumber } from "@/lib/persian"

import { Board } from "./board"
import { MetroMap } from "./metro-map"

export function Home() {
  const progress = useProgress()
  const now = useNow()
  const account = useAccount()
  const unsafe = account.status === "out" && progress !== null && Object.keys(progress.done).length > 0
  const due = progress ? dueWords(progress, now).length : 0
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 pt-2 pb-8">
      <Board progress={progress} />
      {due >= 5 && (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
          <p className="min-w-0 flex-1 text-sm leading-relaxed">
            <strong className="font-semibold">{formatNumber(due)} کلمه</strong> وقت مرورشان رسیده.
          </p>
          <Button asChild variant="flat" color="primary">
            <Link href="/wiederholen"><RefreshIcon className="size-5" />مرور کن</Link>
          </Button>
        </div>
      )}
      {unsafe && (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
          <p className="min-w-0 flex-1 text-sm leading-relaxed">پیشرفتت فقط روی همین دستگاه است. با حساب، از هر دستگاهی ادامه می‌دهی.</p>
          <Button asChild variant="flat" color="primary">
            <Link href="/profile"><CloudUploadIcon className="size-5" />نگهش دار</Link>
          </Button>
        </div>
      )}
      {progress ? (
        <MetroMap progress={progress} />
      ) : (
        <div aria-hidden className="flex flex-col gap-4">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
        </div>
      )}
    </main>
  )
}
