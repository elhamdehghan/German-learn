"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { type ReactNode, useEffect } from "react"

import { FlameIcon, GuideIcon, RefreshIcon, TrainIcon, UserIcon } from "@/components/icons"
import { WordsIcon } from "@/components/learn/icons"
import { De } from "@/components/learn/text"
import { AppBar, AppBarActions, AppBarLeading } from "@/components/ui/app-bar"
import { Badge } from "@/components/ui/badge"
import { BottomNavigation, BottomNavigationItem } from "@/components/ui/bottom-navigation"
import { Button } from "@/components/ui/button"
import { ControlSizeProvider } from "@/components/ui/control-size"
import { ProgressCircle } from "@/components/ui/progress"
import { useNow } from "@/lib/learn/clock"
import { dueWords, streak, xpOn } from "@/lib/learn/progress"
import { useProgress } from "@/lib/learn/store"
import { formatNumber } from "@/lib/persian"

const TABS = [
  { href: "/", label: "مسیر", icon: TrainIcon },
  { href: "/words", label: "لغت", icon: WordsIcon },
  { href: "/review", label: "مرور", icon: RefreshIcon },
  { href: "/guide", label: "راهنما", icon: GuideIcon },
] as const

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const active = TABS.findLast((tab) => (tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href)))?.href ?? ""
  const progress = useProgress()
  const now = useNow()
  const due = progress ? dueWords(progress, now).length : 0

  useEffect(() => {
    for (const tab of TABS) router.prefetch(tab.href)
  }, [router])

  return (
    <ControlSizeProvider size="lg" mobileSize="xl" asChild>
      <div className="mx-auto min-h-dvh w-full max-w-5xl md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-e border-border-subtle p-4 md:flex">
          <Brand />
          <nav aria-label="بخش‌ها" className="flex flex-col gap-1">
            {TABS.map(({ href, label, icon: Icon }) => (
              <Button key={href} asChild variant={active === href ? "flat" : "ghost"} color={active === href ? "primary" : "default"} className="justify-start">
                <Link href={href} aria-current={active === href ? "page" : undefined}>
                  <Icon className="size-5" />
                  {label}
                  {href === "/review" && due > 0 && <span className="ms-auto tabular-nums">{formatNumber(due)}</span>}
                </Link>
              </Button>
            ))}
          </nav>
        </aside>
        <div className="flex min-w-0 flex-col pb-24 md:pb-8">
          <AppBar sticky variant="transparent" className="bg-background pt-[env(safe-area-inset-top)] md:hidden">
            <AppBarLeading><Brand /></AppBarLeading>
            <AppBarActions><DayStatus /><AccountLink /></AppBarActions>
          </AppBar>
          <div className="hidden items-center justify-end px-4 pt-4 md:flex"><DayStatus /><AccountLink /></div>
          {children}
        </div>
        <BottomNavigation value={active} onValueChange={(href) => router.push(href || "/")} indicator="pill" className="md:hidden" aria-label="بخش‌ها">
          {TABS.map(({ href, label, icon: Icon }) => (
            <BottomNavigationItem
              key={href}
              value={href}
              label={label}
              icon={<Icon className="size-6" />}
              badge={href === "/review" && due > 0 ? <Badge size="sm" color="destructive" className="min-w-5 justify-center px-1">{formatNumber(Math.min(due, 99))}</Badge> : undefined}
            />
          ))}
        </BottomNavigation>
      </div>
    </ControlSizeProvider>
  )
}

function Brand() {
  return (
    <Link href="/" className="flex min-h-11 items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <TrainIcon className="size-5" strokeWidth={2} />
      </span>
      <De className="text-xl font-bold">Einstieg</De>
    </Link>
  )
}

/** Account and settings moved out of the tabs; they are needed now and then, not daily. */
function AccountLink() {
  return (
    <Button asChild size="icon-lg" variant="ghost" aria-label="حساب و تنظیمات">
      <Link href="/profile"><UserIcon className="size-6" /></Link>
    </Button>
  )
}

/** Streak and today's goal. */
function DayStatus() {
  const progress = useProgress()
  const now = useNow()
  if (!progress || !now) return <div className="h-11" />
  const days = streak(progress, now)
  const xp = xpOn(progress, now)
  const { goal } = progress.settings
  return (
    <Link
      href="/profile"
      aria-label={`${formatNumber(days)} روز پشت‌سرهم، امروز ${formatNumber(xp)} از ${formatNumber(goal)} امتیاز`}
      className="flex min-h-11 items-center gap-3 rounded-lg px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className={`flex items-center gap-1 font-bold tabular-nums ${days ? "text-orange-subtle-foreground" : "text-muted-foreground"}`}>
        <FlameIcon className="size-6" />
        {formatNumber(days)}
      </span>
      <span className="flex items-center gap-2 text-sm font-medium tabular-nums">
        <ProgressCircle aria-hidden size="sm" className="size-7" color={xp >= goal ? "success" : "primary"} value={Math.min(xp, goal)} max={goal} />
        {formatNumber(xp)} از {formatNumber(goal)}
      </span>
    </Link>
  )
}
