import { useState } from 'react'
import { useApp } from '../ctx'
import { DAY_NAMES, WEEK_ORDER } from '../lib/dates'
import { emptyData, seedData } from '../lib/store'
import { Choice } from '../ui'
import { HOURS, NotifRows } from './Onboarding'

type Confirm = null | 'restart' | 'seed' | 'wipe'

function Row({ title, value, open, onToggle }: { title: string; value: string; open: boolean; onToggle: () => void }) {
  return (
    <button
      className="card"
      aria-expanded={open}
      onClick={onToggle}
      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', marginBottom: 10, fontSize: 20, width: '100%', textAlign: 'right' }}
    >
      <span>{title}</span>
      <span>
        {value} {open ? '⌄' : '‹'}
      </span>
    </button>
  )
}

export function SettingsScreen() {
  const { data, update, go, previewNotif } = useApp()
  const s = data.settings
  const [open, setOpen] = useState<null | 'school' | 'off' | 'days'>(null)
  const [confirm, setConfirm] = useState<Confirm>(null)
  const set = (p: Partial<typeof s>) => update((d) => ({ ...d, settings: { ...d.settings, ...p } }))
  const hoursLabel = (v: number) => (v === 180 ? 'ثلاث ساعات' : HOURS.find((h) => h.value === v)?.label ?? '')
  const daysLabel = s.noStudy.length ? WEEK_ORDER.filter((w) => s.noStudy.includes(w)).map((w) => DAY_NAMES[w]).join('، ') : 'ولا يوم'


  const confirmText: Record<Exclude<Confirm, null>, [string, string, string, () => void]> = {
    restart: ['تبدأ الخطة من جديد؟', 'بنصفّر اللي خلّصته ونرتّب الخطة من اليوم. تقييماتك تبقى.', 'إيه، ابدأ من جديد', () => update((d) => ({ ...d, done: {}, planLog: {} }))],
    seed: ['تعبّي بيانات تجريبية؟', 'بتنحذف بياناتك الحالية وتنحط ٤ مواد جاهزة للعرض.', 'إيه، عبّيها', () => update((d) => seedData({ ...d, offset: 0 }))],
    wipe: ['تمسح كل شي؟', 'بتنحذف كل التقييمات والإعدادات من هذا الجهاز.', 'إيه، امسح', () => {
      update(() => emptyData())
      go('welcome')
    }],
  }

  return (
    <>
      <h1 className="h1">الإعدادات</h1>
      <section className="stg" style={{ display: 'flex', flexDirection: 'column' }}>
        <div className="label" style={{ paddingBottom: 8 }}>
          حدّ المذاكرة
        </div>
        <Row title="يوم الدوام" value={hoursLabel(s.schoolMin)} open={open === 'school'} onToggle={() => setOpen(open === 'school' ? null : 'school')} />
        {open === 'school' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 10, marginBottom: 14 }}>
            {HOURS.map((h) => <Choice key={h.value} height={52} label={h.label} picked={s.schoolMin === h.value} onClick={() => set({ schoolMin: h.value })} />)}
          </div>
        )}
        <Row title="يوم الإجازة" value={hoursLabel(s.offMin)} open={open === 'off'} onToggle={() => setOpen(open === 'off' ? null : 'off')} />
        {open === 'off' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 10, marginBottom: 14 }}>
            {HOURS.map((h) => <Choice key={h.value} height={52} label={h.label} picked={s.offMin === h.value} onClick={() => set({ offMin: h.value })} />)}
          </div>
        )}
        <Row title="أيام ما تذاكر فيها" value={daysLabel} open={open === 'days'} onToggle={() => setOpen(open === 'days' ? null : 'days')} />
        {open === 'days' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            {WEEK_ORDER.map((w) => {
              const picked = s.noStudy.includes(w)
              return <Choice key={w} height={48} label={DAY_NAMES[w]} picked={picked} onClick={() => set({ noStudy: picked ? s.noStudy.filter((x) => x !== w) : [...s.noStudy, w] })} />
            })}
          </div>
        )}
      </section>

      <section style={{ display: 'flex', flexDirection: 'column' }}>
        <div className="label" style={{ paddingBottom: 8 }}>
          الإشعارات
        </div>
        <NotifRows compact />
        <div className="muted" style={{ fontSize: 15 }}>
          على الآيباد والجوال: أضف بتلحّق للشاشة الرئيسية من زر المشاركة عشان يشتغل مثل التطبيق.
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="label">الخطة</div>
        <button className="card" style={{ padding: '16px 20px', fontSize: 20, textAlign: 'right' }} onClick={() => setConfirm('restart')}>
          ابدأ الخطة من جديد
        </button>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="label">وضع التجربة</div>
        <div className="muted" style={{ fontSize: 15, marginTop: -4 }}>
          للعرض: جرّب التطبيق بمواد جاهزة، أو قدّم التاريخ يوم وشوف كيف تتعدّل الخطة.
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button className="btn btn-glass" style={{ height: 52, padding: '0 22px', fontSize: 17, fontWeight: 400 }} onClick={() => setConfirm('seed')}>
            عبّي ببيانات تجريبية
          </button>
          <button
            className="btn btn-glass"
            style={{ height: 52, padding: '0 22px', fontSize: 17, fontWeight: 400 }}
            onClick={() => {
              update((d) => ({ ...d, offset: d.offset + 1 }))
              go('today')
            }}
          >
            جرّب يوم فات
          </button>
          {data.offset !== 0 && (
            <button className="btn btn-glass" style={{ height: 52, padding: '0 22px', fontSize: 17, fontWeight: 400 }} onClick={() => update((d) => ({ ...d, offset: 0 }))}>
              رجّع لتاريخ اليوم
            </button>
          )}
          <button className="btn btn-glass" style={{ height: 52, padding: '0 22px', fontSize: 17, fontWeight: 400, color: '#8E9096' }} onClick={() => setConfirm('wipe')}>
            امسح كل البيانات
          </button>
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="label">جرّب التنبيه</div>
        <div className="muted" style={{ fontSize: 15, marginTop: -4 }}>
          شوف كيف يوصلك التنبيه.
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {([
            ['morning', 'تنبيه الصباح'],
            ['evening', 'تنبيه المساء'],
            ['crunch', 'تنبيه قبل الزنقة'],
          ] as const).map(([k, label]) => (
            <button key={k} className="btn btn-glass" style={{ height: 52, padding: '0 22px', fontSize: 17, fontWeight: 400 }} onClick={() => previewNotif(k)}>
              {label}
            </button>
          ))}
        </div>
      </section>

      {confirm && (
        <div className="sheet-bg" onClick={() => setConfirm(null)}>
          <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="head" style={{ fontSize: 26 }}>
              {confirmText[confirm][0]}
            </div>
            <div className="muted" style={{ fontSize: 18 }}>
              {confirmText[confirm][1]}
            </div>
            <button
              className="btn btn-glass"
              style={{ height: 56, fontSize: 18 }}
              onClick={() => {
                confirmText[confirm][3]()
                setConfirm(null)
              }}
            >
              {confirmText[confirm][2]}
            </button>
            <button className="btn-link" onClick={() => setConfirm(null)}>
              إلغاء
            </button>
          </div>
        </div>
      )}
    </>
  )
}
