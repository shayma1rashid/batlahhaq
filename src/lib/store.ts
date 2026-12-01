// App state, persisted in localStorage (this hackathon build has no server).

import { useCallback, useEffect, useMemo, useState } from 'react'
import { addDays, toKey, weekStart } from './dates'
import type { Assessment, DoneMap, Settings } from './planner'
import { buildPlan, itemsOf } from './planner'

export interface AppData {
  version: 1
  seenWelcome: boolean
  onboarded: boolean
  assessments: Assessment[]
  done: DoneMap
  settings: Settings
  offset: number // demo time travel, in days
  planLog: Record<string, number> // day → number of items planned at the start of that day
  notified: Record<string, string> // 'morning' | 'evening' | crunch:aid → last day sent
}

export const DEFAULT_SETTINGS: Settings = {
  schoolMin: 120,
  offMin: 180,
  schoolDays: [0, 1, 2, 3, 4],
  noStudy: [5],
  morning: true,
  evening: true,
  morningTime: '07:00',
  eveningTime: '21:00',
}

const KEY = 'batlahhaq:v1'

export const emptyData = (): AppData => ({
  version: 1,
  seenWelcome: false,
  onboarded: false,
  assessments: [],
  done: {},
  settings: DEFAULT_SETTINGS,
  offset: 0,
  planLog: {},
  notified: {},
})

const load = (): AppData => {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyData()
    const d = JSON.parse(raw)
    return { ...emptyData(), ...d, settings: { ...DEFAULT_SETTINGS, ...(d.settings || {}) } }
  } catch {
    return emptyData()
  }
}

export const uid = () => Math.random().toString(36).slice(2, 10)

export function useAppData() {
  const [data, setData] = useState<AppData>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [data])

  const today = addDays(toKey(new Date()), data.offset)
  const plan = useMemo(() => buildPlan(data.assessments, data.settings, data.done, today), [data.assessments, data.settings, data.done, today])

  // Snapshot how many items today started with, so the weekly status has a stable target.
  useEffect(() => {
    if (!data.onboarded || data.planLog[today] !== undefined) return
    const doneToday = Object.values(data.done).filter((d) => d === today).length
    setData((p) => ({ ...p, planLog: { ...p.planLog, [today]: (plan.byDate[today]?.length ?? 0) + doneToday } }))
  }, [today, data.onboarded, data.planLog, data.done, plan])

  const update = useCallback((fn: (d: AppData) => AppData) => setData(fn), [])

  return { data, update, today, plan }
}

/** Demo data for judges: four assessments mid-way through the week. */
export function seedData(base: AppData): AppData {
  const today = addDays(toKey(new Date()), base.offset)
  const mk = (subject: string, title: string, kind: 'exam' | 'project', method: 0 | 1 | 2 | null, inDays: number, names: string[], diffs: (0 | 1 | 2)[]): Assessment => ({
    id: uid(),
    subject,
    title,
    kind,
    method,
    due: addDays(today, inDays),
    units: names.map((name, i) => ({ id: uid(), name, diff: diffs[i] ?? 1 })),
    created: addDays(today, -6),
  })
  const lessons = (n: number) => Array.from({ length: n }, (_, i) => `درس ${String(i + 1).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d])}`)
  const chem = mk('كيمياء', 'اختبار نهائي', 'exam', 0, 13, lessons(6), [1, 1, 2, 1, 1, 0])
  const phys = mk('فيزياء', 'اختبار نصفي', 'exam', 2, 10, lessons(5), [1, 1, 0, 1, 0])
  const arab = mk('عربي', 'بحث التخرج', 'project', null, 8, ['بحث', 'كتابة', 'مراجعة', 'تسليم'], [1, 2, 1, 0])
  const hist = mk('تاريخ', 'كويز', 'exam', 1, 6, lessons(7), [0, 1, 1, 0, 1, 1, 0])
  const settings = base.settings
  const done: DoneMap = {}
  const planLog: Record<string, number> = {}
  // Mark the early work as done, spread over the previous days of this week.
  const ws = weekStart(today)
  const pastDays: string[] = []
  for (let d = addDays(today, -5); d < today; d = addDays(d, 1)) pastDays.push(d)
  const toDone = [
    ...itemsOf(chem, settings).slice(0, 8),
    ...itemsOf(phys, settings).slice(0, 6),
    ...itemsOf(arab, settings).slice(0, 1),
    ...itemsOf(hist, settings).slice(0, 15),
  ]
  toDone.forEach((it, i) => {
    const d = pastDays[i % pastDays.length]
    done[it.key] = d
  })
  pastDays.forEach((d) => {
    if (d >= ws) planLog[d] = Object.values(done).filter((x) => x === d).length
  })
  return { ...base, seenWelcome: true, onboarded: true, assessments: [chem, phys, arab, hist], done, planLog, notified: {} }
}
