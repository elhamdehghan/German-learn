"use client"

import { useTheme } from "next-themes"

import { BoltIcon, CheckIcon, FlameIcon, StarIcon } from "@/components/icons"
import { AccountCard } from "@/components/learn/account-card"
import { WordsIcon } from "@/components/learn/icons"
import { Stats } from "@/components/learn/stats"
import { ProgressCircle } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useNow } from "@/lib/learn/clock"
import { outline } from "@/lib/learn/course"
import { GOALS, isLessonDone, streak, totalXp, week } from "@/lib/learn/progress"
import { updateSettings, useProgress } from "@/lib/learn/store"
import { formatNumber } from "@/lib/persian"
import { cn } from "@/lib/utils"

const GOAL_NAME: Record<(typeof GOALS)[number], string> = { 20: "آرام", 40: "جدی", 60: "فشرده" }
const weekday = new Intl.DateTimeFormat("fa-IR", { weekday: "long" })

export function Profile() {
  const progress = useProgress()
  const now = useNow()
  const { theme, setTheme } = useTheme()

  if (!progress || !now) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-2">
        <h1 className="text-2xl leading-snug font-bold">پیشرفت و تنظیمات</h1>
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </main>
    )
  }

  const { goal, sound, speak } = progress.settings
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 pt-2">
      <h1 className="text-2xl leading-snug font-bold">پیشرفت و تنظیمات</h1>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">این هفته</h2>
        <ol className="flex justify-between gap-1 rounded-xl border border-border bg-card p-4">
          {week(progress, now).map((day, i) => {
            const name = weekday.format(new Date(`${day.key}T12:00:00`))
            const reached = day.xp >= goal
            return (
              <li key={day.key} className="flex flex-col items-center gap-2" aria-label={`${name}: ${formatNumber(day.xp)} امتیاز`}>
                {reached ? (
                  <span className="flex size-8 items-center justify-center rounded-full bg-success text-success-foreground"><CheckIcon className="size-4" strokeWidth={3} /></span>
                ) : (
                  <ProgressCircle aria-hidden size="sm" value={day.xp} max={goal} />
                )}
                <span aria-hidden className={cn("text-sm", i === 6 ? "font-bold" : "text-muted-foreground")}>{name[0]}</span>
              </li>
            )
          })}
        </ol>
        <Stats
          label="آمار"
          items={[
            { label: "روز پشت‌سرهم", value: formatNumber(streak(progress, now)), icon: <FlameIcon /> },
            { label: "امتیاز کل", value: formatNumber(totalXp(progress)), icon: <BoltIcon /> },
            { label: "کلمه", value: formatNumber(Object.keys(progress.words).length), icon: <WordsIcon /> },
            { label: "درس تمام", value: formatNumber(outline.filter((lesson) => isLessonDone(progress, lesson.n)).length), icon: <StarIcon /> },
          ]}
        />
      </section>

      <AccountCard />

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">تنظیمات</h2>
        <div className="flex flex-col gap-2">
          <span id="goal" className="font-medium">هدف روزانه</span>
          <ToggleGroup type="single" aria-labelledby="goal" variant="outline" fullWidth disallowEmptySelection value={String(goal)} onValueChange={(value) => updateSettings({ goal: Number(value) })}>
            {GOALS.map((value) => (
              <ToggleGroupItem key={value} value={String(value)}>{GOAL_NAME[value]} ({formatNumber(value)})</ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="text-sm text-muted-foreground">هر تمرین ۱۰ تا ۲۵ امتیاز دارد؛ ۲۰ امتیاز یعنی حدود ده دقیقه در روز.</p>
        </div>
        <div className="flex flex-col gap-2">
          <span id="theme" className="font-medium">پوسته</span>
          <ToggleGroup type="single" aria-labelledby="theme" variant="outline" fullWidth disallowEmptySelection value={theme ?? "system"} onValueChange={(value) => setTheme(String(value))}>
            <ToggleGroupItem value="system">مثل گوشی</ToggleGroupItem>
            <ToggleGroupItem value="light">روشن</ToggleGroupItem>
            <ToggleGroupItem value="dark">تیره</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <Setting id="sound" title="صدای درست و غلط" text="زنگ کوتاه بعد از هر جواب. تلفظ‌ها همیشه پخش می‌شوند." checked={sound} onChange={(value) => updateSettings({ sound: value })} />
        <Setting id="speak" title="تمرین‌های گفتاری" text="اگر جایی هستی که نمی‌شود حرف زد، خاموشش کن." checked={speak} onChange={(value) => updateSettings({ speak: value })} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">روی صفحهٔ اصلی گوشی</h2>
        <p className="leading-relaxed text-muted-foreground">
          در آیفون دکمهٔ اشتراک‌گذاری مرورگر را بزن و «افزودن به صفحهٔ اصلی» را انتخاب کن. در اندروید همین گزینه در منوی کروم است. بعد از آن مثل یک اپ باز می‌شود.
        </p>
      </section>
    </main>
  )
}

function Setting({ id, title, text, checked, onChange }: { id: string; title: string; text: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center gap-4">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span id={id} className="font-medium">{title}</span>
        <span id={`${id}-text`} className="text-sm leading-relaxed text-muted-foreground">{text}</span>
      </span>
      <Switch aria-labelledby={id} aria-describedby={`${id}-text`} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}
