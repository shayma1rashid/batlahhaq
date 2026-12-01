import { useState } from 'react'
import { useApp } from '../ctx'
import { ar, daysWord, fmtMin, longDate } from '../lib/dates'
import { itemsOf, METHODS, stagesOf, statsOf, type Assessment, type AssessmentStats, type Difficulty } from '../lib/planner'
import { DiffSeg } from '../ui'

export const statusLine = (a: Assessment, st: AssessmentStats) => {
  if (st.finished) return 'خلّصت كل المطلوب'
  if (st.past) return 'انتهى الموعد'
  if (st.atRisk) return 'محتاج تزيد شوي عشان تلحّق'
  const what = a.kind === 'exam' ? 'الاختبار' : 'التسليم'
  return st.bufferDays ? `بتخلّص قبل ${what} ب${daysWord(st.bufferDays)}` : `ماشي صح`
}

const daysLeftLabel = (n: number) => (n <= 0 ? 'انتهى' : n === 1 ? 'بكرة' : 'يوم باقي')

export function Subjects() {
  const { data, plan, today, go } = useApp()
  const list = [...data.assessments].sort((x, y) => (x.due < y.due ? -1 : 1))
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <h1 className="h1">المواد</h1>
        <button className="btn btn-lime" onClick={() => go('add', { addFrom: 'app' })} style={{ height: 56, padding: '0 24px', fontSize: 19 }}>
          + أضف تقييم
        </button>
      </div>
      {list.length === 0 && (
        <div className="muted" style={{ fontSize: 20, padding: '40px 0', textAlign: 'center' }}>
          ما أضفت شي للحين. أضف اختبار أو مشروع وبنقسّمه لك.
        </div>
      )}
      <div className="stg grid2">
        {list.map((a) => {
          const st = statsOf(a, data.settings, data.done, plan, today)
          return (
            <button
              key={a.id}
              onClick={() => go('detail', { detailId: a.id })}
              style={{
                minHeight: 236, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 6, padding: '24px 26px', borderRadius: 28,
                border: '1px solid var(--line)', background: 'linear-gradient(180deg,rgba(251,251,251,0.06),rgba(251,251,251,0.02))', textAlign: 'right',
                opacity: st.past ? 0.55 : 1,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                <span className="head" style={{ fontSize: 26 }}>
                  {a.subject}
                </span>
                <span aria-hidden="true" className="muted" style={{ fontSize: 22 }}>
                  ‹
                </span>
              </div>
              <span className="muted" style={{ fontSize: 16 }}>
                {a.title} · {longDate(a.due)}
              </span>
              <span style={{ flex: 1 }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', width: '100%' }}>
                <span style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  {st.daysLeft > 1 && (
                    <span className="head" style={{ fontSize: 32, lineHeight: 1.2 }}>
                      {ar(st.daysLeft)}
                    </span>
                  )}
                  <span className="muted" style={{ fontSize: 15 }}>
                    {daysLeftLabel(st.daysLeft)}
                  </span>
                </span>
                <span style={{ fontSize: 18 }}>{ar(st.pct)}٪</span>
              </div>
              <div className="bar" style={{ marginTop: 6, width: '100%' }}>
                <div style={{ width: `${st.pct}%` }} />
              </div>
              <span className="muted" style={{ fontSize: 15, marginTop: 6 }}>
                {statusLine(a, st)}
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}

export function Detail() {
  const { data, update, plan, today, go, toast, detailId } = useApp()
  const [confirm, setConfirm] = useState(false)
  const a = data.assessments.find((x) => x.id === detailId)
  if (!a) {
    return (
      <button className="btn-link" onClick={() => go('subjects')}>
        › المواد
      </button>
    )
  }
  const s = data.settings
  const st = statsOf(a, s, data.done, plan, today)
  const items = itemsOf(a, s)
  const stages = stagesOf(a)

  const toggleStage = (uid: string, unitName: string, si: number) => {
    const keys = items.filter((i) => i.uid === uid && i.stage === si).map((i) => i.key)
    const before: Record<string, string | undefined> = Object.fromEntries(keys.map((k) => [k, data.done[k]]))
    const allDone = keys.every((k) => data.done[k])
    update((d) => {
      const n = { ...d.done }
      keys.forEach((k) => (allDone ? delete n[k] : (n[k] = n[k] ?? today)))
      return { ...d, done: n }
    })
    if (!allDone) {
      const stageText = a.kind === 'exam' ? `، ${stages[si]}` : ''
      toast(`سجّلت: ${a.subject}، ${unitName}${stageText}`, () =>
        update((d) => {
          const n = { ...d.done }
          keys.forEach((k) => (before[k] ? (n[k] = before[k]!) : delete n[k]))
          return { ...d, done: n }
        }),
      )
    }
  }
  const setDiff = (uid: string, diff: Difficulty) =>
    update((d) => ({ ...d, assessments: d.assessments.map((x) => (x.id === a.id ? { ...x, units: x.units.map((u) => (u.id === uid ? { ...u, diff } : u)) } : x)) }))
  const remove = () => {
    update((d) => ({ ...d, assessments: d.assessments.filter((x) => x.id !== a.id) }))
    go('subjects')
  }

  return (
    <>
      <button onClick={() => go('subjects')} style={{ alignSelf: 'flex-start', border: 'none', background: 'none', padding: 0, fontSize: 18 }}>
        › المواد
      </button>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h1 className="h1">{a.subject}</h1>
        <div style={{ fontSize: 18 }}>
          {a.title} · {longDate(a.due)} · {a.kind === 'exam' && a.method !== null ? METHODS[a.method].name : 'مشروع'}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, maxWidth: 560 }}>
          <div className="bar" style={{ flex: 1 }}>
            <div style={{ width: `${st.pct}%` }} />
          </div>
          <span style={{ fontSize: 18 }}>{ar(st.pct)}٪</span>
        </div>
        <div className="muted" style={{ fontSize: 16 }}>
          {statusLine(a, st)}
        </div>
      </div>
      <div className="stg" style={{ display: 'flex', flexDirection: 'column' }}>
        {a.units.map((u) => {
          const mine = items.filter((i) => i.uid === u.id)
          const left = mine.filter((i) => !data.done[i.key]).reduce((acc, i) => acc + i.min, 0)
          const est = left === 0 ? 'خلص' : fmtMin(left) + (left > 90 ? ` · على ${daysWord(Math.ceil(left / 90))}` : '')
          return (
            <div key={u.id} className="card lesson">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 20, fontWeight: 600 }}>{u.name}</span>
                <span style={{ fontSize: 14, color: '#95B0DF' }}>{est}</span>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {stages.map((label, si) => {
                  const keys = mine.filter((i) => i.stage === si)
                  const isDone = keys.length > 0 && keys.every((i) => data.done[i.key])
                  return (
                    <button
                      key={si}
                      aria-pressed={isDone}
                      onClick={() => toggleStage(u.id, u.name, si)}
                      style={{
                        height: 40, padding: '0 16px', borderRadius: 999, fontSize: 16,
                        ...(isDone
                          ? { background: '#F5FFC7', color: '#040404', border: '1px solid #F5FFC7' }
                          : { background: 'rgba(255,255,255,0.07)', color: '#FBFBFB', border: '1px solid var(--line)' }),
                      }}
                    >
                      {isDone ? `✓ ${label}` : label}
                    </button>
                  )
                })}
              </div>
              <DiffSeg width="100%" height={44} value={u.diff} onChange={(d) => setDiff(u.id, d)} />
            </div>
          )
        })}
      </div>
      <button className="btn-link muted" style={{ alignSelf: 'flex-start', fontSize: 16 }} onClick={() => setConfirm(true)}>
        احذف التقييم
      </button>
      {confirm && (
        <div className="sheet-bg" onClick={() => setConfirm(false)}>
          <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="head" style={{ fontSize: 26 }}>
              تحذف {a.subject}؟
            </div>
            <div className="muted" style={{ fontSize: 18 }}>
              بتنحذف كل مهامه من الخطة.
            </div>
            <button className="btn btn-glass" style={{ height: 56, fontSize: 18 }} onClick={remove}>
              إيه، احذفه
            </button>
            <button className="btn-link" onClick={() => setConfirm(false)}>
              إلغاء
            </button>
          </div>
        </div>
      )}
    </>
  )
}
