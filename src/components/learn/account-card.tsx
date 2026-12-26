"use client"

import { type FormEvent, useState } from "react"

import { CheckCircleIcon, CloudUploadIcon } from "@/components/icons"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { ControlSizeProvider } from "@/components/ui/control-size"
import { PasswordField } from "@/components/ui/password-field"
import { TextField } from "@/components/ui/text-field"
import { type AuthProblem, deleteAccount, signIn, signOut, signUp, syncNow, useAccount } from "@/lib/learn/account"

const PROBLEM: Record<AuthProblem, string> = {
  exists: "با این ایمیل قبلاً حساب ساخته شده. وارد شو.",
  wrong: "ایمیل یا رمز درست نیست.",
  weak: "رمز باید دست‌کم ۸ نویسه باشد.",
  email: "این ایمیل درست به نظر نمی‌رسد.",
  busy: "تعداد تلاش‌ها زیاد بود. کمی بعد دوباره امتحان کن.",
  network: "ارتباط با سرور برقرار نشد. اینترنت را بررسی کن.",
}

const SYNC = {
  idle: "آمادهٔ ذخیره",
  busy: "در حال ذخیره",
  saved: "همه‌چیز ذخیره شده",
  offline: "الان وصل نیست؛ با برگشت اینترنت ذخیره می‌شود",
}

export function AccountCard() {
  const account = useAccount()
  const [mode, setMode] = useState<"up" | "in">("up")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [problem, setProblem] = useState<AuthProblem | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (account.status === "unavailable" || account.status === "loading") return null

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (mode === "up" && password.length < 8) return setProblem("weak")
    setBusy(true)
    setProblem(null)
    const result = await (mode === "up" ? signUp : signIn)(email.trim(), password)
    setBusy(false)
    setProblem(result)
    if (result === "exists") setMode("in")
    if (!result) setPassword("")
  }

  if (account.status === "in") {
    return (
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
        <div className="flex items-start gap-3">
          {account.sync === "saved" ? <CheckCircleIcon className="size-6 text-success-subtle-foreground" /> : <CloudUploadIcon className="size-6 text-muted-foreground" />}
          <div className="min-w-0 flex-1">
            <h2 className="text-lg leading-snug font-bold">پیشرفتت همگام است</h2>
            <p className="truncate text-sm text-muted-foreground"><bdi dir="ltr">{account.email}</bdi></p>
            <p role="status" className="text-sm text-muted-foreground">{SYNC[account.sync]}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">با خروج، پیشرفت از این دستگاه پاک می‌شود ولی در حسابت می‌ماند.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {account.sync === "offline" && <Button variant="flat" color="primary" onClick={() => void syncNow()}>دوباره ذخیره کن</Button>}
          <Button variant="outline" onClick={() => void signOut().then((ok) => setProblem(ok ? null : "network"))}>خروج از حساب</Button>
          <Button variant="ghost" color="destructive" onClick={() => setDeleting(true)}>حذف حساب</Button>
        </div>
        {problem === "network" && <Alert color="destructive"><AlertDescription>{PROBLEM.network}</AlertDescription></Alert>}
        <AlertDialog open={deleting} onOpenChange={setDeleting}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>حساب حذف شود؟</AlertDialogTitle>
              <AlertDialogDescription>حساب و پیشرفت ذخیره‌شده روی سرور برای همیشه پاک می‌شود. پیشرفت روی همین دستگاه می‌ماند.</AlertDialogDescription>
            </AlertDialogHeader>
            <ControlSizeProvider size="xl" asChild>
              <AlertDialogFooter>
                <AlertDialogCancel>نگهش دار</AlertDialogCancel>
                <AlertDialogAction onClick={() => void deleteAccount().then((ok) => setProblem(ok ? null : "network"))}>حذف حساب</AlertDialogAction>
              </AlertDialogFooter>
            </ControlSizeProvider>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg leading-snug font-bold">{mode === "up" ? "پیشرفتت را نگه دار" : "ورود به حساب"}</h2>
        <p className="leading-relaxed text-muted-foreground">
          {mode === "up"
            ? "الان همه‌چیز فقط روی همین دستگاه است. با یک حساب رایگان، روی گوشی و لپ‌تاپ از همان‌جا ادامه می‌دهی."
            : "پیشرفت این دستگاه با حسابت یکی می‌شود و چیزی از دست نمی‌رود."}
        </p>
      </div>
      <form className="flex flex-col gap-8" onSubmit={(event) => void submit(event)}>
        <div className="flex flex-col gap-4">
          <TextField label="ایمیل" type="email" name="email" autoComplete="email" required value={email} onValueChange={setEmail} />
          <PasswordField
            label="رمز عبور"
            name="password"
            autoComplete={mode === "up" ? "new-password" : "current-password"}
            required
            description={mode === "up" ? "دست‌کم ۸ نویسه. جایی یادداشتش کن، چون فعلاً بازیابی رمز با ایمیل نداریم." : undefined}
            value={password}
            onValueChange={setPassword}
          />
          {problem && <Alert color="destructive"><AlertDescription>{PROBLEM[problem]}</AlertDescription></Alert>}
        </div>
        <Button type="submit" color="primary" fullWidth loading={busy}>{mode === "up" ? "ساخت حساب" : "ورود"}</Button>
      </form>
      <Button
        variant="ghost"
        color="primary"
        onClick={() => {
          setMode(mode === "up" ? "in" : "up")
          setProblem(null)
        }}
      >
        {mode === "up" ? "حساب دارم، وارد می‌شوم" : "حساب ندارم، می‌سازم"}
      </Button>
    </section>
  )
}
