"use client"

import { useState } from "react"

import { Auto, De } from "@/components/learn/text"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { TextField } from "@/components/ui/text-field"
import { checkTyped } from "@/lib/learn/answers"
import type { FormField } from "@/lib/learn/types"
import { formatNumber, toEnDigits } from "@/lib/persian"
import { cn } from "@/lib/utils"

import { Ask, Footer, Screen } from "./frame"
import type { Props } from "./questions"

const isWide = (field: FormField) => field.type === "tel" || field.type === "email"

function isRight(field: FormField, given: string, answer: string): boolean {
  const value = toEnDigits(given)
  if (field.type === "tel" || field.type === "number") return value.replace(/\D/g, "") === answer.replace(/\D/g, "")
  if (field.type === "email") return value.trim().toLowerCase() === answer
  return checkTyped(value, answer, false).ok
}

/** A whole form, filled in from what somebody says about themselves. Wrong fields can be put right on the spot. */
export function FormQuestion({ item, reply, onReply }: Props<"form">) {
  const { form, person } = item
  const [values, setValues] = useState(() => reply?.fields ?? form.labels.map(() => ""))
  const [wrong, setWrong] = useState<number[]>([])
  const [checked, setChecked] = useState(false)
  const left = values.filter((value) => !value.trim()).length

  function submit() {
    if (reply || left > 0) return
    const misses = form.labels.flatMap((field, i) => (isRight(field, values[i], person.values[i]) ? [] : [i]))
    setWrong(misses)
    setChecked(true)
    if (misses.length) {
      document.querySelector<HTMLInputElement>(`[data-form-field="${misses[0]}"]`)?.focus()
      return
    }
    onReply(
      checked
        ? { ok: null, title: "فرم کامل شد!", note: "خودت اشتباه‌ها رو درست کردی.", fields: values }
        : { ok: true, title: "فرم رو بی‌غلط پر کردی!", fields: values },
    )
  }

  function reveal() {
    setWrong([])
    setValues(person.values)
    onReply({ ok: null, title: "این هم فرم کامل", note: "جواب‌ها رو با متن مقایسه کن و یک بار دیگه تمرین کن.", fields: person.values })
  }

  return (
    <>
      <Screen>
        <header className="flex flex-col gap-1">
          <Ask>{item.ask}</Ask>
          <p className="leading-relaxed text-muted-foreground">متن رو بخون و مشخصات این آدم رو توی فرم بنویس.</p>
        </header>
        <De className="rounded-xl bg-primary-subtle p-4 text-lg leading-relaxed text-primary-subtle-foreground">{person.text}</De>
        <Card className="gap-5 p-4">
          <div className="flex flex-col gap-1 border-b border-border-subtle pb-4 text-center">
            <De className="text-xl leading-snug font-bold">{form.de}</De>
            <p className="text-sm text-muted-foreground">{form.fa}</p>
          </div>
          <form
            id="lesson-form"
            noValidate
            dir="ltr"
            autoComplete="off"
            className="grid grid-cols-2 items-start gap-x-3 gap-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              submit()
            }}
          >
            {form.labels.map((field, i) => (
              <TextField
                key={field.de}
                data-form-field={i}
                className={cn(isWide(field) && "col-span-2")}
                label={<De>{field.de}</De>}
                lang="de"
                dir="ltr"
                type={field.type === "number" ? "text" : field.type}
                inputMode={field.type === "number" ? "numeric" : undefined}
                faDigits={false}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                readOnly={Boolean(reply)}
                invalid={wrong.includes(i)}
                errorMessage={<span dir="rtl"><Auto>{field.fa}</Auto> رو دوباره ببین</span>}
                value={values[i]}
                onValueChange={(value) => {
                  setValues(values.map((old, at) => (at === i ? value : old)))
                  setWrong(wrong.filter((at) => at !== i))
                }}
              />
            ))}
          </form>
        </Card>
      </Screen>
      {!reply && (
        <Footer>
          {wrong.length > 0 && (
            <p role="status" className="text-center text-sm text-muted-foreground">
              {formatNumber(wrong.length)} خانه هنوز درست نیست. اصلاحش کن و دوباره بررسی کن.
            </p>
          )}
          <Button type="submit" form="lesson-form" color="primary" fullWidth disabled={left > 0}>
            {left > 0 ? `${formatNumber(left)} خانه مانده` : "بررسی فرم"}
          </Button>
          {checked && <Button variant="ghost" fullWidth onClick={reveal}>جواب‌ها رو نشون بده</Button>}
        </Footer>
      )}
    </>
  )
}
