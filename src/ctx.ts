import { createContext, useContext } from 'react'
import type { AppData } from './lib/store'
import type { Plan } from './lib/planner'

export type Screen = 'welcome' | 'add' | 'limit' | 'notifs' | 'ready' | 'today' | 'subjects' | 'detail' | 'plan' | 'settings'

export interface Ctx {
  data: AppData
  update: (fn: (d: AppData) => AppData) => void
  today: string
  plan: Plan
  go: (s: Screen, opts?: { detailId?: string; addFrom?: 'onboarding' | 'app'; planView?: 'week' | 'month' }) => void
  toast: (text: string, undo?: () => void) => void
  previewNotif: (kind: 'morning' | 'evening' | 'crunch') => void
  addFrom: 'onboarding' | 'app'
  detailId: string | null
  planView: 'week' | 'month'
}

export const AppCtx = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(AppCtx)
