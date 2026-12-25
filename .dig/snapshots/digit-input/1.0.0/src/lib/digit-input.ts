import { normalizeArabicChars, toEnDigits, toFaDigits } from "@/lib/persian"

/**
 * منطقِ فارسیِ فیلدِ ورودی، بدون هیچ فریم‌ورکی: ارقام فارسی با مقدارِ لاتین پشتشان، گروه‌بندیِ هزارگان
 * و گروه‌های ثابت (کارت)، یکدست‌کردنِ حروف عربی، جهتِ پیش‌فرض و جای مکان‌نما.
 *
 * Input در ری‌اکت، Vue و Angular همین یک فایل را به کار می‌برند (پورت‌ها کپیِ بایت‌به‌بایت دارند و تستِ
 * sync جلوی جدا شدنشان را می‌گیرد)، پس قاعده‌های فارسی فقط یک جا نوشته و اصلاح می‌شوند.
 */

const ANY_DIGIT = /[0-9۰-۹٠-٩]/
/** جداکننده‌هایی که خودمان می‌گذاریم یا کاربر ممکن است تایپ کند. */
const GROUP_SEPARATORS = /[٬,]/g
/** جداکنندهٔ هزارگان فارسی (U+066C)، همان چیزی که Intl با locale fa-IR می‌دهد. */
const GROUP_SEPARATOR = "٬"

export function countDigits(value: string): number {
  return (value.match(/[0-9۰-۹٠-٩]/g) ?? []).length
}

/** جای مکان‌نما بعد از n اُمین رقم؛ چون گروه‌بندی طول رشته را عوض می‌کند. */
export function caretAfterDigits(value: string, digits: number): number {
  if (digits <= 0) return 0
  let seen = 0
  for (let index = 0; index < value.length; index++) {
    if (ANY_DIGIT.test(value[index])) {
      seen++
      if (seen === digits) return index + 1
    }
  }
  return value.length
}

/** ۱۲۳۴۵۶۷.۸۹ → ۱٬۲۳۴٬۵۶۷.۸۹ — فقط بخش صحیح گروه‌بندی می‌شود. */
export function groupThousands(latin: string): string {
  const [integer, ...fraction] = latin.split(".")
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, GROUP_SEPARATOR)
  return fraction.length > 0 ? `${grouped}.${fraction.join("")}` : grouped
}

/** 6104337852 با [4,4,4,4] → «6104 3378 52». */
export function splitDigitGroups(latin: string, groups: number[]): string {
  const parts: string[] = []
  let index = 0
  for (const size of groups) {
    if (index >= latin.length) break
    parts.push(latin.slice(index, index + size))
    index += size
  }
  return parts.join(" ")
}

export type DigitInputOptions = {
  type?: string
  inputMode?: string
  dir?: string
  faDigits?: boolean
  groupDigits?: boolean
  digitGroups?: number[]
  normalizeArabic?: boolean
}

export type DigitInputBehavior = {
  isFile: boolean
  useNormalizeArabic: boolean
  useFaDigits: boolean
  /** type نهایی؛ number با ارقام فارسی text می‌شود چون مرورگر رقم فارسی را در number نمی‌پذیرد. */
  type: string | undefined
  inputMode: string | undefined
  useDigitGroups: boolean
  digitGroups: number[]
  groupedLength: number
  useGroupDigits: boolean
  dir: string
  /** maxLength نهایی؛ با digitGroups فاصله‌ها هم حساب می‌شوند. */
  maxLength: (requested: number | undefined) => number | undefined
}

/**
 * از پراپ‌های فیلد، رفتارِ نهایی را می‌سازد.
 *
 * - هر فیلدی که ذاتاً عددی است (number، tel، inputMode عددی) پیش‌فرض ارقام فارسی می‌گیرد؛ با
 *   faDigits=false خاموش و با faDigits روی فیلدِ متنی روشن می‌شود.
 * - گروه‌بندیِ هزارگان برای مبلغ (inputMode=decimal) پیش‌فرض است، نه برای کد ملی و کارت.
 * - جهت پیش‌فرض rtl است، چون dir=auto در فیلدِ خالی به ltr برمی‌گردد و مکان‌نما سمتِ چپ می‌پرد؛ فقط
 *   محتوای ذاتاً لاتین (عدد، ایمیل، نشانی، تلفن) ltr می‌شود.
 */
export function resolveDigitInput(options: DigitInputOptions): DigitInputBehavior {
  const { type, inputMode, dir, faDigits, groupDigits, digitGroups = [], normalizeArabic = true } = options
  const isFile = type === "file"
  const useNormalizeArabic = normalizeArabic && !isFile
  const numericByNature =
    type === "number" || type === "tel" || inputMode === "numeric" || inputMode === "decimal" || inputMode === "tel"
  const useFaDigits = faDigits ?? numericByNature
  const resolvedType = useFaDigits && (type === "number" || type === undefined) ? "text" : type
  const resolvedInputMode = inputMode ?? (useFaDigits ? (type === "tel" ? "tel" : "numeric") : undefined)
  const useDigitGroups = useFaDigits && digitGroups.length > 0
  const groupedLength = useDigitGroups ? digitGroups.reduce((sum, size) => sum + size, 0) : 0
  const useGroupDigits = useFaDigits && !useDigitGroups && (groupDigits ?? resolvedInputMode === "decimal")
  const latinByNature =
    useFaDigits ||
    resolvedType === "number" ||
    resolvedType === "email" ||
    resolvedType === "url" ||
    resolvedType === "tel" ||
    resolvedInputMode === "numeric" ||
    resolvedInputMode === "decimal" ||
    resolvedInputMode === "tel"
  return {
    isFile,
    useNormalizeArabic,
    useFaDigits,
    type: resolvedType,
    inputMode: resolvedInputMode,
    useDigitGroups,
    digitGroups,
    groupedLength,
    useGroupDigits,
    dir: dir ?? (latinByNature ? "ltr" : "rtl"),
    // با digitGroups طولِ رقم‌ها را خودِ toBareLatin محدود می‌کند؛ maxLengthِ رقمی (مثلاً ۱۶) فاصله‌ها را
    // حساب نمی‌کند و تایپ را زودتر می‌بندد.
    maxLength: (requested) => (useDigitGroups ? groupedLength + digitGroups.length - 1 : requested),
  }
}

/** رشتهٔ تایپ‌شده → مقدار لاتینِ بدون جداکننده (چیزی که به فرم می‌رود). */
export function toBareLatin(value: string, behavior: DigitInputBehavior): string {
  const latin = toEnDigits(value).replace(/[٫،]/g, ".")
  if (behavior.useDigitGroups) return latin.replace(/\D/g, "").slice(0, behavior.groupedLength)
  const bare = behavior.useGroupDigits ? latin.replace(GROUP_SEPARATORS, "") : latin
  // فیلدِ عددی حرف نمی‌پذیرد: «صقثص» در موبایل یا کد ملی همان‌جا حذف می‌شود. مبلغ ممیز و تلفن + را نگه می‌دارد.
  if (behavior.inputMode === "numeric") return bare.replace(/\D/g, "")
  if (behavior.inputMode === "decimal") return bare.replace(/[^\d.]/g, "")
  if (behavior.inputMode === "tel") return bare.replace(/[^\d+]/g, "")
  return bare
}

/** مقدار لاتین → رشته‌ای که کاربر می‌بیند. */
export function toDisplay(bare: string, behavior: DigitInputBehavior): string {
  return toFaDigits(
    behavior.useDigitGroups
      ? splitDigitGroups(bare, behavior.digitGroups)
      : behavior.useGroupDigits
        ? groupThousands(bare)
        : bare
  )
}

/** مقدارِ بیرونی (prop، v-model یا فرم) → متنی که در فیلد نوشته می‌شود. */
export function displayOf(value: string, behavior: DigitInputBehavior): string {
  if (behavior.useFaDigits) return toDisplay(toBareLatin(value, behavior), behavior)
  return behavior.useNormalizeArabic ? normalizeArabicChars(value) : value
}

export type DigitInputEdit = {
  /** متنی که باید در فیلد بماند. */
  value: string
  /** جای مکان‌نما؛ null یعنی دست نزن. */
  caret: number | null
  /** آیا متنِ فیلد باید عوض شود؟ */
  changed: boolean
  /** مقداری که بیرون می‌رود (v-model، onValueChange، فرم): با ارقام فارسی لاتینِ بدون جداکننده. */
  emitted: string
}

/**
 * یک ویرایشِ کاربر (رویداد input) را پردازش می‌کند؛ ترتیب و نتیجه دقیقاً همان handleChange نسخهٔ ری‌اکت است:
 *   ۱. حروف عربی (ي، ك، …) → فارسی؛ جایگزینی حرف‌به‌حرف است، پس مکان‌نما با طولِ پیشوندِ یکدست‌شده می‌ماند.
 *   ۲. فیلدِ لاتین (ایمیل، نشانی، کد): رقمِ فارسی یا عربی همان‌جا لاتین می‌شود.
 *   ۳. ارقام فارسی: مکان‌نما با «چندمین رقم» شمرده می‌شود نه اندیس، چون گروه‌بندی طول را عوض می‌کند.
 */
export function editDigitInput(raw: string, caret: number | null, behavior: DigitInputBehavior): DigitInputEdit {
  let value = raw
  let nextCaret: number | null = null
  let changed = false

  if (behavior.useNormalizeArabic) {
    const normalized = normalizeArabicChars(value)
    if (normalized !== value) {
      const beforeCaret = caret === null ? null : normalizeArabicChars(value.slice(0, caret)).length
      value = normalized
      changed = true
      if (beforeCaret !== null) {
        caret = beforeCaret
        nextCaret = beforeCaret
      }
    }
  }

  if (!behavior.useFaDigits && !behavior.isFile && behavior.dir === "ltr" && /[۰-۹٠-٩]/.test(value)) {
    value = toEnDigits(value)
    changed = true
    if (caret !== null) nextCaret = caret
  }

  if (behavior.useFaDigits) {
    const digitsBeforeCaret = caret === null ? null : countDigits(value.slice(0, caret))
    const shown = toDisplay(toBareLatin(value, behavior), behavior)
    if (shown !== value) {
      value = shown
      changed = true
      if (digitsBeforeCaret !== null) nextCaret = caretAfterDigits(shown, digitsBeforeCaret)
    }
  }

  return {
    value,
    caret: nextCaret,
    changed,
    emitted: behavior.useFaDigits ? toBareLatin(value, behavior) : value,
  }
}
