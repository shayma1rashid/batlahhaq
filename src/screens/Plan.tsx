import { useState } from 'react'
import { useApp } from '../ctx'
import { addDays, ar, DAY_NAMES, dayMonth, fmtMin, fromKey, MONTHS, toKey, WEEK_ORDER, weekday, weekStart } from '../lib/dates'
import { capacityOf, itemsOf, type WorkItem } from '../lib/planner'
import { Seg } from '../ui'

interface DayInfo {
  items: { title: string; done: boolean; min: number }[]
  total: number
  rest: boolean
  dues: string[]
}

function useDayInfo() {
  const { data, plan, today } = useApp()
  const all = new Map<string, WorkItem>(data.assessments.flatMap((a) => itemsOf(a, data.settings)).map((i) => [i.key, i]))
  const doneBy: Record<string, WorkItem[]> = {}
  Object.entries(data.done).forEach(([k, d]) => {
    const it = all.get(k)
    if (it) (doneBy[d] ??= []).push(it)
  })
  return (d: string): DayInfo => {
    const doneItems = (doneBy[d] ?? []).map((i) => ({ title: i.title, done: true, min: i.min }))
    const planned = d >= today ? (plan.byDate[d] ?? []).map((i) => ({ title: i.title, done: false, min: i.min })) : []
    const items = [...doneItems, ...planned]
    return {
      items,
      total: items.reduce((acc, i) => acc + i.min, 0),
      rest: capacityOf(data.settings, d) === 0 && items.length === 0,
      dues: data.assessments.filter((a) => a.due === d).map((a) => `${a.kind === 'exam' ? 'اختبار' : 'تسليم'} ${a.subject}`),
    }
  }
}

function Items({ info, size = 18 }: { info: DayInfo; size?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: size }}>
      {info.dues.map((t) => (
        <span key={t} style={{ color: '#95B0DF', fontWeight: 600 }}>
          {t}
        </span>
      ))}
      {info.rest && <span className="muted">يوم راحة</span>}
      {info.items.map((i, n) => (
        <span key={n} style={i.done ? { color: '#8E9096' } : undefined}>
          {i.done ? `✓ ${i.title}` : i.title}
        </span>
      ))}
    </div>
  )
}

export function PlanScreen() {
  const { today, planView, go } = useApp()
  const info = useDayInfo()
  const [cursor, setCursor] = useState(() => today.slice(0, 7))
  const [sel, setSel] = useState(today)
  const month = planView === 'month'

  const ws = weekStart(today)
  const week = Array.from({ length: 7 }, (_, i) => addDays(ws, i))

  const [y, m] = cursor.split('-').map(Number)
  const first = toKey(new Date(y, m - 1, 1))
  const lead = (weekday(first) + 1) % 7
  const daysIn = new Date(y, m, 0).getDate()
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => addDays(first, i))]
  while (cells.length % 7) cells.push(null)
  const shift = (n: number) => setCursor(toKey(new Date(y, m - 1 + n, 1)).slice(0, 7))
  const selInfo = info(sel)
  const shortMin = (n: number) => (n ? fmtMin(n).replace(' دقيقة', 'د') : '')

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <h1 className="h1">الخطة</h1>
        <Seg
          tone="lime"
          height={48}
          fontSize={18}
          style={{ width: 240 }}
          value={planView}
          onChange={(v) => go('plan', { planView: v })}
          options={[
            { label: 'أسبوع', value: 'week' },
            { label: 'شهر', value: 'month' },
          ]}
        />
      </div>

      {!month && (
        <div className="stg" style={{ display: 'flex', flexDirection: 'column' }}>
          {week.map((d) => {
            const i = info(d)
            const isToday = d === today
            return (
              <div key={d} className="card weekrow" style={{ opacity: d < today ? 0.7 : 1, borderColor: isToday ? 'rgba(149,176,223,0.6)' : undefined }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 20, fontWeight: 600 }}>{isToday ? `اليوم · ${DAY_NAMES[weekday(d)]}` : DAY_NAMES[weekday(d)]}</span>
                  <span className="muted" style={{ fontSize: 16 }}>
                    {dayMonth(d)}
                  </span>
                </div>
                <Items info={i} />
                <span className="muted" style={{ fontSize: 17, textAlign: 'left' }}>
                  {i.total ? fmtMin(i.total) : ''}
                </span>
              </div>
            )
          })}
        </div>
      )}

      {month && (
        <div className="month">
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button aria-label="الشهر السابق" className="btn-glass" onClick={() => shift(-1)} style={{ width: 44, height: 44, borderRadius: 999, fontSize: 20 }}>
                ›
              </button>
              <span style={{ fontSize: 22, fontWeight: 600 }}>
                {MONTHS[m - 1]} {ar(y)}
              </span>
              <button aria-label="الشهر الجاي" className="btn-glass" onClick={() => shift(1)} style={{ width: 44, height: 44, borderRadius: 999, fontSize: 20 }}>
                ‹
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,minmax(0,1fr))', gap: 6 }}>
              {WEEK_ORDER.map((w) => (
                <span key={w} style={{ fontSize: 14, textAlign: 'center', padding: '4px 0' }}>
                  {DAY_NAMES[w].replace('ال', '')}
                </span>
              ))}
              {cells.map((d, n) => {
                if (!d) return <span key={n} />
                const i = info(d)
                const picked = d === sel
                const isToday = d === today
                return (
                  <button
                    key={d}
                    onClick={() => setSel(d)}
                    aria-pressed={picked}
                    aria-label={dayMonth(d)}
                    style={{
                      height: 'clamp(48px,7vw,72px)', borderRadius: 999, padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
                      border: isToday ? '2px solid #95B0DF' : '1px solid var(--line)',
                      background: picked ? '#FBFBFB' : d < today ? 'transparent' : 'rgba(255,255,255,0.05)',
                      color: picked ? '#040404' : d < today ? '#8E9096' : '#FBFBFB',
                      position: 'relative',
                    }}
                  >
                    <span style={{ fontSize: 'clamp(15px,1.8vw,20px)', fontWeight: 600 }}>{ar(fromKey(d).getDate())}</span>
                    <span style={{ fontSize: 11, color: picked ? '#26282D' : '#8E9096', whiteSpace: 'nowrap' }}>{shortMin(i.total)}</span>
                    {i.dues.length > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 6, width: 6, height: 6, borderRadius: 3, background: '#95B0DF' }} />}
                  </button>
                )
              })}
            </div>
          </div>
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 22, fontWeight: 600 }}>{sel === today ? `اليوم · ${DAY_NAMES[weekday(sel)]}` : DAY_NAMES[weekday(sel)]}</span>
              <span className="muted" style={{ fontSize: 16 }}>
                {dayMonth(sel)}
                {sel < today ? ' · يوم فات' : ''}
              </span>
            </div>
            {selInfo.dues.map((t) => (
              <div key={t} style={{ color: '#95B0DF', fontWeight: 600, fontSize: 18 }}>
                {t}
              </div>
            ))}
            {selInfo.items.map((i, n) => (
              <div key={n} className="card" style={{ fontSize: 17, padding: '10px 18px', color: i.done ? '#8E9096' : undefined }}>
                {i.done ? `✓ ${i.title}` : i.title}
              </div>
            ))}
            {selInfo.rest && <span className="muted">يوم راحة</span>}
            {!selInfo.rest && !selInfo.items.length && !selInfo.dues.length && <span className="muted">ما في مهام</span>}
            {selInfo.total > 0 && <span style={{ fontSize: 17, fontWeight: 600 }}>{fmtMin(selInfo.total)}</span>}
          </aside>
        </div>
      )}
    </>
  )
}
