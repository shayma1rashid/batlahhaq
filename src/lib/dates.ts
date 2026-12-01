// Date helpers. All dates are local calendar days stored as 'YYYY-MM-DD'.

export const toKey = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (k: string, n: number) => {
  const d = fromKey(k)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export const diffDays = (a: string, b: string) =>
  Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 86400000)

export const weekday = (k: string) => fromKey(k).getDay() // 0 = Sunday … 6 = Saturday

/** Week starts on Saturday. */
export const weekStart = (k: string) => addDays(k, -((weekday(k) + 1) % 7))

export const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)])

export const DAY_NAMES = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
export const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

/** UI order of weekdays (Saturday first) mapped to getDay() values. */
export const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5]

export const dayMonth = (k: string) => {
  const d = fromKey(k)
  return `${ar(d.getDate())} ${MONTHS[d.getMonth()]}`
}

export const longDate = (k: string) => `${DAY_NAMES[weekday(k)]} ${dayMonth(k)}`

export const fmtMin = (n: number) => {
  const hh = Math.floor(n / 60)
  const mm = n % 60
  const ht = hh === 0 ? '' : hh === 1 ? 'ساعة' : hh === 2 ? 'ساعتين' : `${ar(hh)} ساعات`
  if (mm === 0) return ht || `${ar(0)} دقيقة`
  if (mm === 30 && ht) return `${ht} ونص`
  return ht ? `${ht} و${ar(mm)} دقيقة` : `${ar(mm)} دقيقة`
}

export const daysWord = (n: number) =>
  n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? `${ar(n)} أيام` : `${ar(n)} يوم`
