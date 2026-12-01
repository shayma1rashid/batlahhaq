import { useCallback, useEffect, useRef, useState } from 'react'
import { AppCtx, type Ctx, type Screen } from './ctx'
import { daysWord, fmtMin, toKey } from './lib/dates'
import { statsOf } from './lib/planner'
import { useAppData } from './lib/store'
import { AddAssessment, Limits, Notifs, Ready, Welcome } from './screens/Onboarding'
import { PlanScreen } from './screens/Plan'
import { SettingsScreen } from './screens/Settings'
import { Detail, Subjects } from './screens/Subjects'
import { Today } from './screens/Today'
import { BASE, NavIcon, Streaks } from './ui'

const TABS = [
  { id: 'today', label: 'اليوم' },
  { id: 'subjects', label: 'المواد' },
  { id: 'plan', label: 'الخطة' },
  { id: 'settings', label: 'الإعدادات' },
] as const

export default function App() {
  const { data, update, today, plan } = useAppData()
  const [screen, setScreen] = useState<Screen>(() => (!data.seenWelcome ? 'welcome' : !data.onboarded ? (data.assessments.length ? 'limit' : 'add') : 'today'))
  const [addFrom, setAddFrom] = useState<'onboarding' | 'app'>(data.onboarded ? 'app' : 'onboarding')
  const [detailId, setDetailId] = useState<string | null>(null)
  const [planView, setPlanView] = useState<'week' | 'month'>('week')
  const [toastState, setToastState] = useState<{ text: string; undo?: () => void; id: number } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const [banner, setBanner] = useState<{ title: string; body: string; id: number } | null>(null)
  const bannerTimer = useRef<number | undefined>(undefined)

  const go: Ctx['go'] = useCallback((s, opts) => {
    if (opts?.detailId) setDetailId(opts.detailId)
    if (opts?.addFrom) setAddFrom(opts.addFrom)
    if (opts?.planView) setPlanView(opts.planView)
    setToastState(null)
    setScreen(s)
  }, [])

  const toast: Ctx['toast'] = useCallback((text, undo) => {
    window.clearTimeout(timer.current)
    setToastState({ text, undo, id: Date.now() })
    timer.current = window.setTimeout(() => setToastState(null), 5000)
  }, [])

  // Local reminders while the app is open (real push needs a server; planned for after the hackathon).
  useEffect(() => {
    const check = () => {
      if (!data.onboarded || !('Notification' in window) || Notification.permission !== 'granted') return
      const now = new Date()
      const hm = now.toTimeString().slice(0, 5)
      const realToday = toKey(now)
      const open = plan.byDate[today] ?? []
      const send = (kind: 'morning' | 'evening', body: string) => {
        try {
          new Notification('بتلحّق', { body, icon: `${BASE}icon-192.png` })
        } catch {
          /* some browsers only allow notifications from a service worker */
        }
        update((d) => ({ ...d, notified: { ...d.notified, [kind]: realToday } }))
      }
      const s = data.settings
      if (s.morning && hm >= s.morningTime && hm < s.eveningTime && data.notified.morning !== realToday && open.length)
        send('morning', `عندك ${open.length} مهام اليوم، تقريباً ${fmtMin(open.reduce((a, i) => a + i.min, 0))}.`)
      if (s.evening && hm >= s.eveningTime && data.notified.evening !== realToday && open.length)
        send('evening', `باقي ${open.length} من مهام اليوم. خلّصها أو نعدّلها لك.`)
    }
    check()
    const id = window.setInterval(check, 60000)
    return () => window.clearInterval(id)
  }, [data.onboarded, data.settings, data.notified, plan, today, update])

  // Demo: show how a reminder looks (in-app banner, plus a real system notification when allowed).
  const previewNotif: Ctx['previewNotif'] = useCallback(
    (kind) => {
      const open = plan.byDate[today] ?? []
      const mins = fmtMin(open.reduce((a, i) => a + i.min, 0))
      const near = data.assessments
        .map((a) => ({ a, st: statsOf(a, data.settings, data.done, plan, today) }))
        .filter(({ st }) => !st.finished && !st.past)
        .sort((x, y) => x.st.daysLeft - y.st.daysLeft)[0]
      const body =
        kind === 'morning'
          ? open.length
            ? `صباح الخير! عندك ${open.length} مهام اليوم، تقريباً ${mins}.`
            : 'صباح الخير! عندك ٣ مهام اليوم، تقريباً ساعة ونص.'
          : kind === 'evening'
            ? open.length
              ? `باقي ${open.length} من مهام اليوم. خلّصها أو نعدّلها لك.`
              : 'باقي مهمتين من مهام اليوم. خلّصها أو نعدّلها لك.'
            : near
              ? `${near.a.subject}: باقي ${daysWord(Math.max(1, near.st.daysLeft))} على ${near.a.kind === 'exam' ? 'الاختبار' : 'التسليم'}. يلا نلحّق، تقدر عليها.`
              : 'كيمياء: باقي ٣ أيام على الاختبار. يلا نلحّق، تقدر عليها.'
      const title = kind === 'crunch' ? 'قبل الزنقة' : kind === 'morning' ? 'مهام اليوم' : 'تذكير المساء'
      window.clearTimeout(bannerTimer.current)
      setBanner({ title, body, id: Date.now() })
      bannerTimer.current = window.setTimeout(() => setBanner(null), 6000)
      try {
        if ('Notification' in window) {
          const show = () => new Notification(`بتلحّق · ${title}`, { body, icon: `${BASE}icon-192.png` })
          if (Notification.permission === 'granted') show()
          else if (Notification.permission === 'default') Notification.requestPermission().then((p) => p === 'granted' && show())
        }
      } catch {
        /* the in-app banner is enough */
      }
    },
    [plan, today, data.assessments, data.settings, data.done],
  )

  const ctx: Ctx = { data, update, today, plan, go, toast, previewNotif, addFrom, detailId, planView }
  const inApp = ['today', 'subjects', 'detail', 'plan', 'settings'].includes(screen)
  const tab = screen === 'detail' ? 'subjects' : screen

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app">
        {screen !== 'welcome' && <Streaks />}
        <div className="layer">
          {screen === 'welcome' && <Welcome />}
          {screen === 'add' && <AddAssessment />}
          {screen === 'limit' && <Limits />}
          {screen === 'notifs' && <Notifs />}
          {screen === 'ready' && <Ready />}
          {inApp && (
            <div className="shell">
              <nav className="rail" aria-label="التبويبات">
                {TABS.map((t) => {
                  const a = tab === t.id
                  return (
                    <button key={t.id} aria-current={a ? 'page' : undefined} onClick={() => go(t.id)}>
                      <span
                        className="rail-tile"
                        style={{
                          width: a ? 64 : 52, height: a ? 64 : 52, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: a ? '#F5FFC7' : 'rgba(251,251,251,0.08)', color: a ? '#040404' : 'rgba(251,251,251,0.45)',
                          boxShadow: a ? '0 0 24px rgba(245,255,199,0.22)' : 'inset 0 1px 0 rgba(251,251,251,0.08)', transition: 'all .2s',
                        }}
                      >
                        {NavIcon[t.id](a ? 28 : 24)}
                      </span>
                      <span style={{ fontSize: 15, fontWeight: a ? 600 : 400, color: a ? '#FBFBFB' : '#8E9096' }}>{t.label}</span>
                    </button>
                  )
                })}
              </nav>
              <main key={screen + (detailId ?? '')} className="main scr">
                {screen === 'today' && <Today />}
                {screen === 'subjects' && <Subjects />}
                {screen === 'detail' && <Detail />}
                {screen === 'plan' && <PlanScreen />}
                {screen === 'settings' && <SettingsScreen />}
              </main>
              {toastState && (
                <div key={toastState.id} className="toast" role="status">
                  <span>{toastState.text}</span>
                  {toastState.undo && (
                    <button
                      onClick={() => {
                        toastState.undo?.()
                        setToastState(null)
                      }}
                      style={{ border: 'none', background: 'none', color: '#F5FFC7', fontSize: 18, fontWeight: 600, padding: 0 }}
                    >
                      تراجع
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        {banner && (
          <div key={banner.id} className="notif" role="status" onClick={() => setBanner(null)}>
            <img src={`${BASE}icon-192.png`} alt="" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <b style={{ fontSize: 16 }}>بتلحّق · {banner.title}</b>
                <span style={{ fontSize: 14, color: '#8E9096' }}>الآن</span>
              </div>
              <div style={{ fontSize: 16, lineHeight: 1.5 }}>{banner.body}</div>
            </div>
          </div>
        )}
      </div>
    </AppCtx.Provider>
  )
}
