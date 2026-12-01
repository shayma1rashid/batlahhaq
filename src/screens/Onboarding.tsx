import { useEffect, useRef, useState } from 'react'
import { useApp } from '../ctx'
import { addDays, ar, WEEK_ORDER, DAY_NAMES } from '../lib/dates'
import { METHODS, itemsOf, type Assessment, type Difficulty, type Method } from '../lib/planner'
import { seedData, uid } from '../lib/store'
import { BASE, Choice, DiffSeg, Seg, Toggle } from '../ui'
import { SCENE_HTML } from './scene'

/* ---------------- Welcome ---------------- */

export function Welcome() {
  const { update, go } = useApp()
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const fit = () => setScale(Math.max(window.innerWidth / 1194, window.innerHeight / 802))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  const start = () => {
    update((d) => ({ ...d, seenWelcome: true }))
    go('add', { addFrom: 'onboarding' })
  }
  const demo = () => {
    update((d) => seedData(d))
    go('today')
  }
  return (
    <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column' }}>
      <div className="wl-wrap" aria-hidden="true">
        <div
          style={{ position: 'absolute', left: '50%', top: '50%', width: 1194, height: 802, transform: `translate(-50%,-50%) scale(${scale})` }}
          dangerouslySetInnerHTML={{ __html: SCENE_HTML }}
        />
      </div>
      <div className="wl-content" style={{ paddingInline: 24 }}>
        <img src={`${BASE}brand/wordmark.png`} alt="بتلحّق" style={{ width: 'min(360px,70vw)', height: 'auto', display: 'block' }} />
        <div style={{ fontSize: 'clamp(18px,2.4vw,24px)', color: '#D9DADD' }}>خبّرنا إيش عليك، ونخبّرك كيف بتلحّق!</div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <button className="btn btn-lime" onClick={start} style={{ width: 260, height: 56, fontSize: 20 }}>
            ابدأ
          </button>
          <button className="btn-link" onClick={demo} style={{ color: '#D9DADD', fontSize: 16 }}>
            جرّب ببيانات جاهزة
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Add assessment ---------------- */

interface Row {
  id: string
  name: string
  diff: Difficulty
}

const lessonName = (i: number) => `درس ${ar(i + 1)}`

export function AddAssessment() {
  const { data, update, go, today, addFrom } = useApp()
  const [subject, setSubject] = useState('')
  const [kind, setKind] = useState<'exam' | 'project'>('exam')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const [method, setMethod] = useState<Method | null>(null)
  const [lessons, setLessons] = useState<Row[]>([{ id: uid(), name: '', diff: 1 }])
  const [tasks, setTasks] = useState<Row[]>([])
  const [newTask, setNewTask] = useState('')
  const [details, setDetails] = useState(false)
  const [drag, setDrag] = useState<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const exam = kind === 'exam'
  const subjects = Array.from(new Set(data.assessments.map((a) => a.subject)))
  const chips = subjects.length ? subjects : ['كيمياء', 'فيزياء', 'عربي', 'تاريخ']
  const ready = !!subject.trim() && !!due && due > today && (exam ? method !== null && lessons.length > 0 : tasks.length > 0)

  const setCount = (n: number) => {
    n = Math.max(1, Math.min(30, n))
    setLessons((l) => (n > l.length ? [...l, ...Array.from({ length: n - l.length }, () => ({ id: uid(), name: '', diff: 1 as Difficulty }))] : l.slice(0, n)))
  }
  const addTask = () => {
    const t = newTask.trim()
    if (!t) return
    setTasks((l) => [...l, { id: uid(), name: t, diff: 1 }])
    setNewTask('')
  }
  const move = (from: number, to: number) =>
    setTasks((l) => {
      const c = [...l]
      const [x] = c.splice(from, 1)
      c.splice(to, 0, x)
      return c
    })
  const onPointerMove = (e: React.PointerEvent) => {
    if (drag === null || !listRef.current) return
    const rows = Array.from(listRef.current.querySelectorAll<HTMLElement>('[data-idx]'))
    const over = rows.findIndex((r) => {
      const b = r.getBoundingClientRect()
      return e.clientY >= b.top && e.clientY <= b.bottom
    })
    if (over >= 0 && over !== drag) {
      move(drag, over)
      setDrag(over)
    }
  }

  const save = () => {
    if (!ready) return
    const a: Assessment = {
      id: uid(),
      subject: subject.trim(),
      title: title.trim() || (exam ? 'اختبار' : 'مشروع'),
      kind,
      method: exam ? method : null,
      due,
      units: (exam ? lessons : tasks).map((r, i) => ({ id: r.id, name: r.name.trim() || (exam ? lessonName(i) : `مهمة ${ar(i + 1)}`), diff: r.diff })),
      created: today,
    }
    update((d) => ({ ...d, seenWelcome: true, assessments: [...d.assessments, a] }))
    go(addFrom === 'onboarding' ? 'limit' : 'subjects')
  }
  const cancel = () => (addFrom === 'app' ? go('subjects') : data.assessments.length ? go('limit') : go('welcome'))

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid var(--line)' }}>
        <button onClick={cancel} style={{ minWidth: 80, border: 'none', background: 'none', fontSize: 18, textAlign: 'right', padding: 0 }}>
          إلغاء
        </button>
        <span style={{ fontSize: 22, fontWeight: 600 }}>تقييم جديد</span>
        <span style={{ minWidth: 80 }} />
      </header>
      <div className="page" style={{ paddingTop: 32 }}>
        <div className="scr narrow" style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="label">المادة</span>
            <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="اكتب اسم المادة" />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {chips.map((c) => (
                <button
                  type="button"
                  key={c}
                  className="chip"
                  onClick={() => setSubject(c)}
                  style={subject === c ? { background: '#FBFBFB', color: '#040404' } : { background: 'rgba(255,255,255,0.07)' }}
                >
                  {c}
                </button>
              ))}
            </div>
          </label>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="label">النوع</span>
            <Seg
              value={kind}
              onChange={setKind}
              options={[
                { label: 'اختبار', value: 'exam' },
                { label: 'مشروع', value: 'project' },
              ]}
            />
            <input
              className="input"
              style={{ height: 52, fontSize: 18 }}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={exam ? 'مثلاً: نهائي، نصفي، كويز' : 'مثلاً: عرض تقديمي، بحث، واجب'}
              aria-label={exam ? 'اسم الاختبار' : 'اسم المشروع'}
            />
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="label">{exam ? 'موعد الاختبار' : 'موعد التسليم'}</span>
            <input className="input" type="date" min={addDays(today, 1)} value={due} onChange={(e) => setDue(e.target.value)} />
            {due && due <= today && <span style={{ fontSize: 16, color: '#95B0DF' }}>اختر يوم بعد اليوم</span>}
          </label>

          {exam ? (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span className="label">طريقة المذاكرة</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {METHODS.map((m, i) => (
                    <button
                      key={m.name}
                      type="button"
                      aria-pressed={method === i}
                      onClick={() => setMethod(i as Method)}
                      className="btn-glass"
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 60, padding: '0 18px', borderRadius: 999,
                        border: method === i ? '2px solid #E9EBEE' : '1px solid var(--line)', textAlign: 'right', gap: 12,
                      }}
                    >
                      <span style={{ fontSize: 20, fontWeight: 600 }}>{m.name}</span>
                      <span style={{ fontSize: 16 }}>{m.stages.join(' ← ')}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span className="label">عدد الدروس</span>
                <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--line)', background: 'rgba(251,251,251,0.04)', borderRadius: 999, width: 220, height: 60, overflow: 'hidden' }}>
                  <button type="button" aria-label="أقل" onClick={() => setCount(lessons.length - 1)} style={{ width: 64, height: '100%', border: 'none', background: 'rgba(255,255,255,0.07)', fontSize: 26 }}>
                    −
                  </button>
                  <span className="head" style={{ flex: 1, textAlign: 'center', fontSize: 24 }}>
                    {ar(lessons.length)}
                  </span>
                  <button type="button" aria-label="أكثر" onClick={() => setCount(lessons.length + 1)} style={{ width: 64, height: '100%', border: 'none', background: 'rgba(255,255,255,0.07)', fontSize: 26 }}>
                    +
                  </button>
                </div>
              </div>
              <button type="button" className="btn-link" style={{ textAlign: 'right' }} onClick={() => setDetails(!details)}>
                {details ? 'إخفاء التفاصيل' : 'تفاصيل أكثر: أسماء الدروس وصعوبتها'}
              </button>
              {details && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {lessons.map((r, i) => (
                    <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <input
                        className="input"
                        style={{ flex: 1, minWidth: 140, height: 48, fontSize: 17 }}
                        value={r.name}
                        placeholder={lessonName(i)}
                        onChange={(e) => setLessons((l) => l.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))}
                      />
                      <DiffSeg value={r.diff} onChange={(d) => setLessons((l) => l.map((x) => (x.id === r.id ? { ...x, diff: d } : x)))} />
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span className="label">المهام</span>
                  <span className="muted" style={{ fontSize: 16 }}>
                    اسحب لترتيبها
                  </span>
                </div>
                {tasks.length === 0 && (
                  <button
                    type="button"
                    className="btn btn-glass"
                    style={{ height: 52, fontSize: 17, fontWeight: 400 }}
                    onClick={() => setTasks(['بحث', 'كتابة', 'مراجعة', 'تسليم'].map((name) => ({ id: uid(), name, diff: 1 })))}
                  >
                    استخدم القالب: بحث · كتابة · مراجعة · تسليم
                  </button>
                )}
                <div ref={listRef} onPointerMove={onPointerMove} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)} style={{ display: 'flex', flexDirection: 'column', gap: 10, touchAction: drag !== null ? 'none' : 'auto' }}>
                  {tasks.map((p, i) => (
                    <div
                      key={p.id}
                      data-idx={i}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 14, minHeight: 60, padding: '6px 18px', flexWrap: 'wrap',
                        border: drag === i ? '1px solid #E9EBEE' : '1px solid var(--line)', background: 'rgba(251,251,251,0.04)', borderRadius: 30,
                        opacity: drag === i ? 0.8 : 1,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        onPointerDown={(e) => {
                          ;(e.currentTarget.parentElement?.parentElement as HTMLElement)?.setPointerCapture?.(e.pointerId)
                          setDrag(i)
                        }}
                        style={{ fontSize: 24, color: '#8E9096', cursor: 'grab', touchAction: 'none', padding: '0 4px' }}
                      >
                        ≡
                      </span>
                      <span style={{ flex: 1, fontSize: 20 }}>{p.name}</span>
                      {details && <DiffSeg width={270} value={p.diff} onChange={(d) => setTasks((l) => l.map((x) => (x.id === p.id ? { ...x, diff: d } : x)))} />}
                      <button type="button" aria-label="احذف المهمة" onClick={() => setTasks((l) => l.filter((x) => x.id !== p.id))} style={{ border: 'none', background: 'none', color: '#8E9096', fontSize: 22, padding: '0 4px' }}>
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 60, padding: '0 18px 0 8px', border: '1px dashed rgba(251,251,251,0.22)', borderRadius: 999, background: 'rgba(255,255,255,0.04)' }}>
                  <input
                    aria-label="مهمة جديدة"
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addTask()}
                    placeholder="اكتب مهمة جديدة، مثل: تصميم الشرائح"
                    style={{ flex: 1, minWidth: 0, height: 44, border: 'none', outline: 'none', background: 'transparent', color: '#FBFBFB', fontSize: 18 }}
                  />
                  <button type="button" className="btn" onClick={addTask} style={{ height: 44, padding: '0 20px', background: '#F5F5F6', color: '#121316', fontSize: 16, fontWeight: 400 }}>
                    + أضف
                  </button>
                </div>
              </div>
              {tasks.length > 0 && (
                <button type="button" className="btn-link" style={{ textAlign: 'right' }} onClick={() => setDetails(!details)}>
                  {details ? 'إخفاء التفاصيل' : 'تفاصيل أكثر: صعوبة كل مهمة'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <footer className="foot">
        <button className="btn btn-lime narrow" disabled={!ready} onClick={save} style={{ height: 64, fontSize: 20 }}>
          أضف
        </button>
      </footer>
    </div>
  )
}

/* ---------------- Study limits ---------------- */

export const HOURS = [
  { label: 'ساعة', value: 60 },
  { label: 'ساعتين', value: 120 },
  { label: 'ثلاث', value: 180 },
  { label: 'أربع وأكثر', value: 240 },
]

export function LimitsFields() {
  const { data, update } = useApp()
  const s = data.settings
  const set = (p: Partial<typeof s>) => update((d) => ({ ...d, settings: { ...d.settings, ...p } }))
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="label">يوم الدوام</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 10 }}>{HOURS.map((h) => <Choice key={h.value} label={h.label} picked={s.schoolMin === h.value} onClick={() => set({ schoolMin: h.value })} />)}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="label">يوم الإجازة</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 10 }}>{HOURS.map((h) => <Choice key={h.value} label={h.label} picked={s.offMin === h.value} onClick={() => set({ offMin: h.value })} />)}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="label">أيام ما تذاكر فيها (اختياري)</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {WEEK_ORDER.map((w) => {
            const picked = s.noStudy.includes(w)
            return (
              <Choice
                key={w}
                height={52}
                label={DAY_NAMES[w]}
                picked={picked}
                onClick={() => set({ noStudy: picked ? s.noStudy.filter((x) => x !== w) : [...s.noStudy, w] })}
              />
            )
          })}
        </div>
      </div>
    </>
  )
}

export function Limits() {
  const { go } = useApp()
  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div className="page">
        <div className="scr narrow" style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
          <h1 className="h1">كم تقدر تذاكر باليوم؟</h1>
          <LimitsFields />
        </div>
      </div>
      <footer className="foot">
        <button className="btn btn-lime narrow" onClick={() => go('notifs')} style={{ height: 64, fontSize: 20 }}>
          التالي
        </button>
      </footer>
    </div>
  )
}

/* ---------------- Notifications ---------------- */

export function NotifRows({ compact = false }: { compact?: boolean }) {
  const { data, update } = useApp()
  const s = data.settings
  const set = (p: Partial<typeof s>) => update((d) => ({ ...d, settings: { ...d.settings, ...p } }))
  const rows = [
    { key: 'morning' as const, timeKey: 'morningTime' as const, title: 'الصباح', desc: 'مهام اليوم' },
    { key: 'evening' as const, timeKey: 'eveningTime' as const, title: 'المساء', desc: 'بس إذا باقي شي ما خلّصته' },
  ]
  return (
    <div className="stg" style={{ display: 'flex', flexDirection: 'column' }}>
      {rows.map((r) => (
        <div key={r.key} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: compact ? '12px 20px' : '20px', marginBottom: 10 }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: compact ? 20 : 22, fontWeight: compact ? 400 : 600 }}>{r.title}</span>
            {!compact && (
              <span className="muted" style={{ fontSize: 18 }}>
                {r.desc}
              </span>
            )}
          </div>
          <input
            type="time"
            aria-label={`وقت تنبيه ${r.title}`}
            value={s[r.timeKey]}
            onChange={(e) => set({ [r.timeKey]: e.target.value })}
            style={{ background: 'transparent', border: 'none', color: '#FBFBFB', fontSize: 18, colorScheme: 'dark', width: 120 }}
          />
          <Toggle label={r.title} on={s[r.key]} onClick={() => set({ [r.key]: !s[r.key] })} />
        </div>
      ))}
    </div>
  )
}

export function Notifs() {
  const { go } = useApp()
  const allow = async () => {
    try {
      if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission()
    } catch {
      /* not supported */
    }
    go('ready')
  }
  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div className="page">
        <div className="scr narrow" style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          <h1 className="h1">متى نذكّرك؟</h1>
          <NotifRows />
        </div>
      </div>
      <footer className="foot">
        <button className="btn btn-lime narrow" onClick={allow} style={{ height: 64, fontSize: 20 }}>
          اسمح بالإشعارات
        </button>
        <button className="btn-link" onClick={() => go('ready')}>
          تخطّي
        </button>
      </footer>
    </div>
  )
}

/* ---------------- Plan ready ---------------- */

export function Ready() {
  const { data, update, go, plan, today } = useApp()
  const subjects = new Set(data.assessments.map((a) => a.subject)).size
  const open = data.assessments.flatMap((a) => itemsOf(a, data.settings)).filter((i) => !data.done[i.key]).length
  const days = Object.entries(plan.byDate).filter(([d]) => d >= today)
  const avg = days.length ? days.reduce((acc, [, l]) => acc + l.reduce((x, i) => x + i.min, 0), 0) / days.length / 60 : 0
  const hours = Math.max(0.5, Math.round(avg * 2) / 2)
  const hoursTxt = Number.isInteger(hours) ? ar(hours) : ar(String(hours).replace('.', '٫'))
  const risk = Object.keys(plan.unscheduled).length > 0
  const Stat = ({ n, label }: { n: string; label: string }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span className="head" style={{ fontSize: 'clamp(56px,9vw,88px)', fontWeight: 300 }}>
        {n}
      </span>
      <span className="muted" style={{ fontSize: 20 }}>
        {label}
      </span>
    </div>
  )
  return (
    <div className="scr page" style={{ justifyContent: 'center', gap: 36, textAlign: 'center' }}>
      <img src={`${BASE}brand/symbol.png`} alt="" aria-hidden="true" style={{ height: 96, width: 'auto', marginBottom: -20 }} />
      <div className="muted" style={{ fontSize: 24 }}>
        خطتك جاهزة
      </div>
      <div style={{ display: 'flex', gap: 'clamp(28px,6vw,72px)' }}>
        <Stat n={ar(subjects)} label={subjects === 1 ? 'مادة' : 'مواد'} />
        <Stat n={ar(open)} label="مهمة" />
        <Stat n={hoursTxt} label="ساعة باليوم تقريباً" />
      </div>
      <div className="head" style={{ fontSize: 'clamp(28px,4vw,40px)' }}>
        {risk ? 'محتاج تزيد شوي عشان تلحّق' : 'أنت ماشي صح'}
      </div>
      <button
        className="btn btn-lime"
        onClick={() => {
          update((d) => ({ ...d, onboarded: true, seenWelcome: true }))
          go('today')
        }}
        style={{ width: 'min(360px,90%)', height: 68, fontSize: 22 }}
      >
        يلا نبدأ
      </button>
    </div>
  )
}
