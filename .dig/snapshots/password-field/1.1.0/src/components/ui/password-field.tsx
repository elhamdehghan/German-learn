"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { TextField, type TextFieldProps } from "@/components/ui/text-field"
import {
  CheckIcon as Check,
  EyeIcon as Eye,
  EyeOffIcon as EyeOff,
  XIcon as X,
} from "@/components/icons"

/**
 * فیلد رمز عبور = TextField با سه چیز اختیاری روی آن:
 * دکمهٔ نمایش/پنهان‌کردن، نوار قدرت، و چک‌لیست شرط‌ها.
 *
 * هر سه جدا از هم روشن و خاموش می‌شوند، چون فرم ورود فقط به دکمهٔ نمایش
 * نیاز دارد ولی فرم ثبت‌نام معمولاً هر سه را می‌خواهد.
 *
 * سنجش قدرت اینجا فقط راهنمای بصری است، نه اعتبارسنجی: امتیاز از همان
 * قوانینی می‌آید که به کاربر نشان می‌دهیم، پس چیزی که می‌بیند دقیقاً همان
 * چیزی است که نمره‌اش را ساخته. تصمیم «این رمز قبول است یا نه» را همچنان
 * باید سرور بگیرد.
 */

export type PasswordRule = {
  /** شناسهٔ یکتا برای key در فهرست. */
  id: string
  /** متنی که به کاربر نشان داده می‌شود. */
  label: string
  test: (value: string) => boolean
}

/** رایج‌ترین رمزهایی که هرگز نباید پذیرفته شوند. */
const COMMON_PASSWORDS = [
  "password",
  "123456",
  "12345678",
  "123456789",
  "qwerty",
  "111111",
  "iloveyou",
  "admin",
  "welcome",
  "abc123",
]

export const defaultPasswordRules: PasswordRule[] = [
  {
    id: "length",
    label: "حداقل ۸ نویسه",
    test: (value) => value.length >= 8,
  },
  {
    id: "case",
    label: "هم حرف کوچک و هم بزرگ لاتین (a-z و A-Z)",
    test: (value) => /[a-z]/.test(value) && /[A-Z]/.test(value),
  },
  {
    id: "number",
    label: "حداقل یک رقم (۰-۹) یا نماد",
    test: (value) => /[0-9]/.test(value) || /[^A-Za-z0-9]/.test(value),
  },
  {
    id: "common",
    label: "از رمزهای رایج نباشد",
    test: (value) =>
      value.length > 0 && !COMMON_PASSWORDS.includes(value.toLowerCase()),
  },
]

const STRENGTH_LEVELS = [
  { label: "بسیار ضعیف", bar: "bg-destructive", text: "text-destructive" },
  { label: "ضعیف", bar: "bg-destructive", text: "text-destructive" },
  { label: "متوسط", bar: "bg-warning", text: "text-warning" },
  {
    label: "خوب",
    // یک پله روشن‌تر از --success توپر، نه همان رنگ با opacity کمتر؛ همان
    // فرقِ بصریِ «قوی‌تر از متوسط، هنوز نه کامل» را بدون ترنسپرنسی می‌دهد.
    bar: "bg-(--dig-green-400) dark:bg-(--dig-green-300)",
    text: "text-success",
  },
  { label: "عالی", bar: "bg-success", text: "text-success" },
] as const

/** امتیاز ۰ تا ۴ بر پایهٔ همان قوانینی که به کاربر نشان داده می‌شود. */
export function passwordScore(
  value: string,
  rules: PasswordRule[] = defaultPasswordRules
): number {
  if (value.length === 0) return 0
  return rules.filter((rule) => rule.test(value)).length
}

type PasswordFieldProps = Omit<TextFieldProps, "type" | "children"> & {
  /** دکمهٔ نمایش/پنهان‌کردن رمز در انتهای فیلد. */
  revealToggle?: boolean
  /** نوار قدرت رمز زیر فیلد. */
  strength?: boolean
  /** چک‌لیست شرط‌ها؛ true یعنی قوانین پیش‌فرض، یا خودتان فهرست بدهید. */
  requirements?: boolean | PasswordRule[]
  /**
   * چک‌لیست کی دیده شود. always همیشه زیرِ فیلد؛ weak فقط وقتی کاربر از فیلد بیرون رفته و رمز هنوز همهٔ
   * شرط‌ها را ندارد، و با کامل شدنِ شرط‌ها دوباره پنهان می‌شود. با weak، تا آن لحظه فقط نوارِ رنگی و
   * برچسبِ قدرت راهنماست و فرم خلوت می‌ماند.
   */
  requirementsWhen?: "always" | "weak"
  /** هر بار که امتیاز (۰ تا ۴) عوض می‌شود صدا زده می‌شود. */
  onScoreChange?: (score: number) => void
  revealLabel?: string
  hideLabel?: string
}

function PasswordField({
  revealToggle = true,
  strength = false,
  requirements = false,
  requirementsWhen = "always",
  onScoreChange,
  onBlur,
  onValueChange,
  revealLabel = "نمایش رمز",
  hideLabel = "پنهان‌کردن رمز",
  defaultValue,
  value,
  className,
  classNames,
  ...props
}: PasswordFieldProps) {
  const [visible, setVisible] = React.useState(false)
  const [innerValue, setInnerValue] = React.useState(
    String(defaultValue ?? value ?? "")
  )

  const isControlled = value !== undefined
  const current = isControlled ? String(value ?? "") : innerValue

  const rules = Array.isArray(requirements) ? requirements : defaultPasswordRules
  const score = passwordScore(current, rules)
  const [blurred, setBlurred] = React.useState(false)
  const showRequirements =
    requirements !== false && (requirementsWhen === "always" || (blurred && score < rules.length))
  const level = STRENGTH_LEVELS[Math.min(score, STRENGTH_LEVELS.length - 1)]

  const previousScore = React.useRef(score)
  React.useEffect(() => {
    if (previousScore.current !== score) {
      previousScore.current = score
      onScoreChange?.(score)
    }
  }, [score, onScoreChange])

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <TextField
        type={visible ? "text" : "password"}
        value={isControlled ? value : undefined}
        defaultValue={isControlled ? undefined : defaultValue}
        onBlur={(event) => {
          setBlurred(true)
          onBlur?.(event)
        }}
        onValueChange={(next) => {
          if (!isControlled) setInnerValue(next)
          onValueChange?.(next)
        }}
        // دکمهٔ نمایش رمزِ خود مرورگر (اج) کنار دکمهٔ ما تکراری می‌شود.
        // دکمهٔ چشمِ خودِ Edge باید روی تگِ input پنهان شود (inputClassName ظرفِ فیلد را می‌گیرد، نه input).
        classNames={{ ...classNames, input: cn("[&::-ms-reveal]:hidden", classNames?.input) }}
        endContent={
          revealToggle ? (
            <button
              type="button"
              aria-label={visible ? hideLabel : revealLabel}
              aria-pressed={visible}
              onClick={() => setVisible((previous) => !previous)}
              // آیکون ۱۶ پیکسل است ولی ناحیهٔ لمس ۴۰ پیکسل: padding با margin منفی، بی‌آنکه جای فیلد تغییر کند.
              className="-m-3 flex cursor-pointer items-center justify-center rounded-md p-3 outline-none transition-colors hover:text-foreground focus-visible:ring-[2px] focus-visible:ring-ring/50"
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          ) : undefined
        }
        {...props}
      />

      {strength && (
        <div data-slot="password-strength" className="flex flex-col gap-1.5">
          <div
            className="flex gap-1"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={rules.length}
            aria-valuenow={score}
            aria-valuetext={current.length === 0 ? "خالی" : level.label}
            aria-label="قدرت رمز عبور"
          >
            {rules.map((rule, index) => (
              <span
                key={rule.id}
                className={cn(
                  "h-1 flex-1 rounded-full bg-muted transition-colors duration-200",
                  index < score && level.bar
                )}
              />
            ))}
          </div>
          {current.length > 0 && (
            <p className={cn("text-xs font-medium", level.text)}>
              {level.label}
            </p>
          )}
        </div>
      )}

      {showRequirements && (
        <ul
          data-slot="password-requirements"
          className="flex flex-col gap-1 text-xs"
        >
          {rules.map((rule) => {
            const passed = rule.test(current)
            return (
              <li
                key={rule.id}
                data-passed={passed ? "true" : "false"}
                className={cn(
                  "flex items-center gap-1.5 transition-colors",
                  passed ? "text-success" : "text-muted-foreground"
                )}
              >
                {passed ? (
                  <Check className="size-3.5 shrink-0" />
                ) : (
                  <X className="size-3.5 shrink-0 opacity-50" />
                )}
                <span>{rule.label}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export { PasswordField, type PasswordFieldProps }
