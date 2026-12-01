// Core planning logic for بتلحّق.
// Pure functions: given assessments, settings and completions, produce a day-by-day plan.

import { addDays, diffDays, weekday, weekStart } from './dates'

export type Difficulty = 0 | 1 | 2 // سهل، نص نص، يحتاج شغل
export type Method = 0 | 1 | 2 // فهم، حفظ، مسائل

export interface Unit {
  id: string
  name: string
  diff: Difficulty
}

export interface Assessment {
  id: string
  subject: string
  title: string
  kind: 'exam' | 'project'
  method: Method | null
  due: string // YYYY-MM-DD
  units: Unit[]
  created: string
}

export interface Settings {
  schoolMin: number
  offMin: number
  schoolDays: number[] // getDay() values
  noStudy: number[] // getDay() values
  morning: boolean
  evening: boolean
  morningTime: string
  eveningTime: string
}

/** key → completion date */
export type DoneMap = Record<string, string>

export interface WorkItem {
  key: string
  aid: string
  uid: string
  stage: number
  part: number
  parts: number
  min: number
  title: string
  stageName: string
  diff: Difficulty
}

export const METHODS: { name: string; stages: string[]; base: number[] }[] = [
  { name: 'فهم', stages: ['تلخيص', 'أسئلة', 'ختم'], base: [30, 25, 15] },
  { name: 'حفظ', stages: ['قراءة', 'تسميع', 'تكرار'], base: [25, 20, 15] },
  { name: 'مسائل', stages: ['شرح', 'تمارين', 'اختبار تجريبي'], base: [30, 35, 30] },
]
export const PROJECT_BASE = 60
export const MULT = [1, 1.5, 2]
export const DIFF_LABELS = ['سهل', 'نص نص', 'يحتاج شغل']
export const MAX_CHUNK = 90

export const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5)

export const stagesOf = (a: Assessment) => (a.kind === 'exam' && a.method !== null ? METHODS[a.method].stages : ['خلصت'])
export const baseOf = (a: Assessment, stage: number) =>
  a.kind === 'exam' && a.method !== null ? METHODS[a.method].base[stage] : PROJECT_BASE

export const capacityOf = (s: Settings, day: string) => {
  const w = weekday(day)
  if (s.noStudy.includes(w)) return 0
  return s.schoolDays.includes(w) ? s.schoolMin : s.offMin
}

const partLabel = (p: number, n: number) =>
  n > 1 ? ` (${String(p + 1).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d])}/${String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d])})` : ''

/** All work items of an assessment, in study order. */
export function itemsOf(a: Assessment, s: Settings): WorkItem[] {
  const caps = [s.schoolMin, s.offMin].filter((x) => x > 0)
  const chunk = Math.min(MAX_CHUNK, ...(caps.length ? caps : [MAX_CHUNK]))
  const stages = stagesOf(a)
  const out: WorkItem[] = []
  a.units.forEach((u) => {
    stages.forEach((stageName, si) => {
      const total = round5(baseOf(a, si) * MULT[u.diff])
      const parts = Math.max(1, Math.ceil(total / chunk))
      const per = round5(total / parts)
      for (let p = 0; p < parts; p++) {
        const title =
          a.kind === 'exam'
            ? `${a.subject} · ${u.name} · ${stageName}${partLabel(p, parts)}`
            : `${a.subject} · ${a.title} · ${u.name}${partLabel(p, parts)}`
        out.push({ key: `${a.id}|${u.id}|${si}|${p}`, aid: a.id, uid: u.id, stage: si, part: p, parts, min: per, title, stageName, diff: u.diff })
      }
    })
  })
  return out
}

export const unitStageKeys = (a: Assessment, s: Settings, uid: string, stage: number) =>
  itemsOf(a, s).filter((i) => i.uid === uid && i.stage === stage).map((i) => i.key)

export interface Plan {
  byDate: Record<string, WorkItem[]>
  unscheduled: Record<string, number> // aid → minutes that didn't fit
  finish: Record<string, string | null> // aid → last planned day (null = nothing left)
}

/**
 * Schedules every unfinished item from `today` forward.
 * - Never exceeds daily capacity (today's capacity is reduced by what was already done today).
 * - Paces each assessment evenly, aiming to finish one day before the last possible day.
 * - Pulls work forward when later days can't absorb what is due.
 */
export function buildPlan(list: Assessment[], s: Settings, done: DoneMap, today: string): Plan {
  const byDate: Record<string, WorkItem[]> = {}
  const unscheduled: Record<string, number> = {}
  const finish: Record<string, string | null> = {}

  const active = list
    .filter((a) => diffDays(a.due, today) > 0)
    .sort((x, y) => (x.due < y.due ? -1 : x.due > y.due ? 1 : x.created < y.created ? -1 : 1))
  const queues: Record<string, WorkItem[]> = {}
  active.forEach((a) => {
    queues[a.id] = itemsOf(a, s).filter((i) => !done[i.key])
    finish[a.id] = null
  })
  list.forEach((a) => {
    if (!(a.id in finish)) finish[a.id] = null
  })

  const doneToday = Object.entries(done).filter(([, d]) => d === today)
  const allItems = new Map<string, WorkItem>()
  list.forEach((a) => itemsOf(a, s).forEach((i) => allItems.set(i.key, i)))
  const usedToday = doneToday.reduce((acc, [k]) => acc + (allItems.get(k)?.min ?? 0), 0)

  const cap = (d: string) => Math.max(0, capacityOf(s, d) - (d === today ? usedToday : 0))
  const lastDay = active.reduce((m, a) => (addDays(a.due, -1) > m ? addDays(a.due, -1) : m), today)
  const remaining = (aid: string) => queues[aid].reduce((acc, i) => acc + i.min, 0)
  const studyDays = (from: string, to: string) => {
    let n = 0
    for (let d = from; d <= to; d = addDays(d, 1)) if (cap(d) > 0) n++
    return n
  }
  const capBetween = (from: string, to: string) => {
    let n = 0
    for (let d = from; d <= to; d = addDays(d, 1)) n += cap(d)
    return n
  }

  for (let d = today, guard = 0; d <= lastDay && guard < 400; d = addDays(d, 1), guard++) {
    let left = cap(d)
    if (left <= 0) continue
    const day: WorkItem[] = []
    const open = active.filter((a) => queues[a.id].length && a.due > d)

    // 1) even pacing
    for (const a of open) {
      const withBuffer = studyDays(d, addDays(a.due, -2))
      const n = withBuffer > 0 ? withBuffer : studyDays(d, addDays(a.due, -1))
      if (!n) continue
      const share = remaining(a.id) / n
      let assigned = 0
      const q = queues[a.id]
      while (q.length && q[0].min <= left && (assigned === 0 || assigned + q[0].min <= share + 10)) {
        const it = q.shift()!
        day.push(it)
        assigned += it.min
        left -= it.min
      }
    }
    // 2) pull forward when later capacity can't cover what is due
    for (const a of open) {
      const q = queues[a.id]
      while (q.length && q[0].min <= left) {
        const later = capBetween(addDays(d, 1), addDays(a.due, -1))
        const demand = open.filter((b) => b.due <= a.due).reduce((acc, b) => acc + remaining(b.id), 0)
        if (demand <= later) break
        const it = q.shift()!
        day.push(it)
        left -= it.min
      }
    }
    if (day.length) {
      byDate[d] = day
      day.forEach((i) => (finish[i.aid] = d))
    }
  }
  active.forEach((a) => {
    const r = remaining(a.id)
    if (r > 0) unscheduled[a.id] = r
  })
  return { byDate, unscheduled, finish }
}

export interface AssessmentStats {
  total: number
  doneMin: number
  pct: number
  daysLeft: number
  atRisk: boolean
  finished: boolean
  past: boolean
  bufferDays: number | null
}

export function statsOf(a: Assessment, s: Settings, done: DoneMap, plan: Plan, today: string): AssessmentStats {
  const items = itemsOf(a, s)
  const total = items.reduce((acc, i) => acc + i.min, 0)
  const doneMin = items.filter((i) => done[i.key]).reduce((acc, i) => acc + i.min, 0)
  const finished = doneMin >= total
  const daysLeft = diffDays(a.due, today)
  const past = daysLeft <= 0
  const atRisk = !finished && !past && (plan.unscheduled[a.id] ?? 0) > 0
  const f = plan.finish[a.id]
  const bufferDays = finished ? null : f ? diffDays(a.due, f) : null
  return { total, doneMin, pct: total ? Math.round((doneMin / total) * 100) : 0, daysLeft, atRisk, finished, past, bufferDays }
}

/** Weekly progress used by the status card. */
export function weekProgress(list: Assessment[], _s: Settings, done: DoneMap, planLog: Record<string, number>, plan: Plan, today: string) {
  const ws = weekStart(today)
  const doneThisWeek = Object.values(done).filter((d) => d >= ws && d <= today).length
  let expectedBefore = 0
  for (let d = ws; d < today; d = addDays(d, 1)) expectedBefore += planLog[d] ?? 0
  const todayDone = Object.values(done).filter((d) => d === today).length
  const todayPlanned = (plan.byDate[today]?.length ?? 0) + todayDone
  const expected = expectedBefore + (planLog[today] ?? todayPlanned)
  const tomorrow = plan.byDate[addDays(today, 1)]?.length ?? 0
  const atRisk = list.some((a) => (plan.unscheduled[a.id] ?? 0) > 0)
  let status: 'ahead' | 'ok' | 'behind'
  if (atRisk || doneThisWeek < expectedBefore) status = 'behind'
  else if (tomorrow > 0 && doneThisWeek >= expected + Math.min(tomorrow, 2)) status = 'ahead'
  else status = 'ok'
  return { doneThisWeek, expected, status }
}
