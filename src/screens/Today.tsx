import { useApp } from '../ctx'
import { ar, daysWord, fmtMin, longDate } from '../lib/dates'
import { capacityOf, DIFF_LABELS, itemsOf, statsOf, weekProgress } from '../lib/planner'
import { Star } from '../ui'

export function Today() {
  const { data, update, today, plan, go, toast } = useApp()
  const { assessments, settings, done, planLog } = data

  const all = new Map(assessments.flatMap((a) => itemsOf(a, settings)).map((i) => [i.key, i]))
  const open = plan.byDate[today] ?? []
  const doneToday = Object.entries(done).filter(([k, d]) => d === today && all.has(k))
  const wp = weekProgress(assessments, settings, done, planLog, plan, today)
  const leftMin = open.reduce((acc, i) => acc + i.min, 0)

  const markDone = (key: string, title: string) => {
    update((d) => ({ ...d, done: { ...d.done, [key]: today } }))
    toast(`خلّصت: ${title.split(' · ').join('، ')}`, () =>
      update((d) => {
        const n = { ...d.done }
        delete n[key]
        return { ...d, done: n }
      }),
    )
  }

  const alerts = assessments
    .map((a) => ({ a, st: statsOf(a, settings, done, plan, today) }))
    .filter(({ st }) => !st.finished && !st.past && (st.atRisk || (st.daysLeft <= 3 && st.pct < 70)))
    .sort((x, y) => x.st.daysLeft - y.st.daysLeft)
    .slice(0, 2)

  const statusTitle = wp.status === 'ahead' ? 'متقدّم بيوم' : wp.status === 'ok' ? 'ماشي صح' : 'متأخر شوي'
  const restDay = capacityOf(settings, today) === 0
  const nothingLeft = assessments.length > 0 && assessments.every((a) => statsOf(a, settings, done, plan, today).finished || statsOf(a, settings, done, plan, today).past)

  return (
    <>
      <div className="muted" style={{ fontSize: 16, marginBottom: -12 }}>
        {longDate(today)}
        {data.offset !== 0 && ' · وضع التجربة'}
      </div>
      <section style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 24, borderBottom: '1px solid var(--line)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Star />
          <h1 className="h1">{statusTitle}</h1>
        </div>
        <div style={{ fontSize: 'clamp(18px,2.2vw,24px)' }}>
          خلّصت {ar(wp.doneThisWeek)} مهام هالأسبوع، والمطلوب لين اليوم {ar(wp.expected)}
        </div>
        {wp.status === 'behind' && (
          <div className="muted" style={{ fontSize: 18 }}>
            ولا يهمك، عدّلنا الخطة عشان تلحّق
          </div>
        )}
      </section>

      {alerts.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-label="تنبيهات">
          {alerts.map(({ a, st }) => (
            <div key={a.id} className="card" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 14, borderColor: 'rgba(149,176,223,0.35)' }}>
              <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 5, background: '#95B0DF', flex: 'none' }} />
              <span style={{ flex: 1, fontSize: 18 }}>
                {st.atRisk ? `${a.subject}: الوقت ما يكفي بالحد الحالي. زِد وقت المذاكرة من الإعدادات.` : `${a.subject}: باقي ${daysWord(st.daysLeft)}. يلا نلحّق.`}
              </span>
              {st.atRisk && (
                <button className="btn-link" style={{ fontSize: 16 }} onClick={() => go('settings')}>
                  الإعدادات
                </button>
              )}
            </div>
          ))}
        </section>
      )}

      {open.length > 0 ? (
        <section className="stg" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
            <div style={{ fontSize: 22, fontWeight: 600 }}>مهام اليوم</div>
            <div style={{ fontSize: 20 }}>{fmtMin(leftMin)} تقريباً</div>
          </div>
          {open.map((t, i) => (
            <div key={t.key} className="card" style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '12px 20px', marginBottom: 10 }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                <div style={{ fontSize: 'clamp(18px,2vw,22px)', fontWeight: 600 }}>{t.title}</div>
                <div className="muted" style={{ fontSize: 17 }}>
                  {fmtMin(t.min)} تقريباً · {DIFF_LABELS[t.diff]}
                </div>
              </div>
              <button
                className="btn"
                onClick={() => markDone(t.key, t.title)}
                style={{
                  height: 44, padding: '0 22px', fontSize: 16, flex: 'none',
                  ...(i === 0
                    ? { background: '#F5FFC7', color: '#040404', border: '1px solid #F5FFC7' }
                    : { background: 'rgba(255,255,255,0.07)', color: '#FBFBFB', border: '1px solid var(--line)', fontWeight: 400 }),
                }}
              >
                خلصت
              </button>
            </div>
          ))}
        </section>
      ) : (
        <section style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, textAlign: 'center', minHeight: 280 }}>
          {assessments.length === 0 ? (
            <>
              <div className="head" style={{ fontSize: 'clamp(30px,4vw,44px)' }}>ما عندك شي للحين</div>
              <div className="muted" style={{ fontSize: 20 }}>أضف أول اختبار أو مشروع، ونقسّمه لك يوم بيوم.</div>
              <button className="btn btn-lime" style={{ height: 60, padding: '0 32px', fontSize: 20 }} onClick={() => go('add', { addFrom: 'app' })}>
                أضف تقييم
              </button>
            </>
          ) : nothingLeft ? (
            <>
              <div className="head" style={{ fontSize: 'clamp(30px,4vw,44px)' }}>خلّصت كل شي</div>
              <div className="muted" style={{ fontSize: 20 }}>كفو عليك. أضف التقييم الجاي لما يقرب.</div>
            </>
          ) : doneToday.length > 0 || !restDay ? (
            <>
              <div className="head" style={{ fontSize: 'clamp(30px,4vw,44px)' }}>خلّصت مهام اليوم</div>
              <div className="muted" style={{ fontSize: 20 }}>كفو. ارتاح، أو تقدّم على بكرة.</div>
              <button className="btn btn-glass" style={{ marginTop: 8, height: 60, padding: '0 32px', fontSize: 20 }} onClick={() => go('plan', { planView: 'week' })}>
                شوف مهام بكرة
              </button>
            </>
          ) : (
            <>
              <div className="head" style={{ fontSize: 'clamp(30px,4vw,44px)' }}>اليوم راحة</div>
              <div className="muted" style={{ fontSize: 20 }}>ما في مذاكرة اليوم. نرجع بكرة.</div>
            </>
          )}
        </section>
      )}
    </>
  )
}
