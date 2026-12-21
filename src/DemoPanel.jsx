import React, { useEffect, useState } from 'react'
import { X, Volume2, VolumeX, Vibrate, RotateCcw } from 'lucide-react'
import { useApp, Toggle } from './ui.jsx'
import { fx, isMuted, setMuted, hapticsEnabled, setHaptics, subscribe } from './feedback.js'

const JUMPS = [
  ['splash', 'من البداية'],
  ['home', '1 · تحديد المكان'],
  ['confirm', '2 · تأكيد الرحلة'],
  ['searching', '3 · البحث عن كابتن'],
  ['tracking', '4 · متابعة الكابتن'],
  ['arrived', 'الكابتن وصل'],
  ['onTrip', 'الرحلة بدأت'],
]

const SCENARIOS = [
  ['denied', 'الموقع مرفوض', 'يشتغل من أول البداية: «مش دلوقتي» في إذن الموقع'],
  ['debt', 'عليه مديونية', 'يظهر لما يدوس اطلب'],
  ['payFail', 'الحجز على البطاقة يفشل', 'لحد ما يغيّر طريقة الدفع'],
  ['noCaptain', 'مفيش كابتن متاح', 'أثناء البحث: نوع أسرع أو استنى بإشعار'],
  ['late', 'الكابتن يتأخر', 'وقت جديد، والإلغاء يبقى مجاني'],
  ['weakNet', 'النت ضعيف', 'آخر موقع ووقت تحديثه'],
]

export default function DemoPanel({ onClose }) {
  const { s, set, act } = useApp()
  const [, force] = useState(0)
  useEffect(() => subscribe(() => force((n) => n + 1)), [])
  const cur = s.phase === 'found' ? 'tracking' : s.phase === 'tracking' && s.trip?.arrivedAt ? 'arrived' : s.phase
  return (
    <div className="demo-panel">
      <div className="row between">
        <div>
          <h3>إيفو · بروتوتايب الراكب</h3>
          <div className="flow-hint">v9 · كل الزراير جوه الموبايل شغالة. اللوحة دي للعرض بس.</div>
        </div>
        {onClose && (
          <button className="icon-btn sm" onClick={onClose} aria-label="قفل">
            <X size={18} />
          </button>
        )}
      </div>

      <h4>روح لشاشة</h4>
      <div className="jump">
        {JUMPS.map(([k, l]) => (
          <button key={k} className={cur === k ? 'on' : ''} onClick={() => (fx.tap(), act.jump(k), onClose?.())}>
            {l}
          </button>
        ))}
      </div>

      <h4>حالات بديلة من اليوزر فلو</h4>
      {SCENARIOS.map(([k, l, d]) => (
        <button key={k} className="sw" onClick={() => (fx.select(), act.setScen(k, !s.scen[k]))}>
          <span className="stack">
            <span className="k">{l}</span>
            <span className="d">{d}</span>
          </span>
          <Toggle on={s.scen[k]} />
        </button>
      ))}

      <h4>أحداث</h4>
      <div className="jump">
        <button disabled={s.phase !== 'confirm'} style={{ opacity: s.phase === 'confirm' ? 1 : 0.4 }} onClick={() => (act.expirePrice(), onClose?.())}>
          خلّي السعر المثبت يخلص
        </button>
        <button disabled={!['found', 'tracking'].includes(s.phase) || s.trip?.arrivedAt} style={{ opacity: ['found', 'tracking'].includes(s.phase) && !s.trip?.arrivedAt ? 1 : 0.4 }} onClick={() => (act.arriveNow(), onClose?.())}>
          الكابتن يوصل دلوقتي
        </button>
        <button disabled={!s.trip?.arrivedAt || s.phase !== 'tracking'} style={{ opacity: s.trip?.arrivedAt && s.phase === 'tracking' ? 1 : 0.4 }} onClick={() => (act.startOnTrip(), onClose?.())}>
          الكابتن دخّل الرمز
        </button>
        <button
          onClick={() => {
            act.jump('home')
            setTimeout(() => {
              set({ homeMode: 'search', searchFor: 'dest', query: 'مطعم البيك' })
            }, 50)
            onClose?.()
          }}
        >
          بحث مالوش نتايج
        </button>
      </div>

      <h4>سرعة الوقت في الرحلة</h4>
      <div className="jump">
        {[1, 6, 20].map((v) => (
          <button key={v} className={s.speed === v ? 'on' : ''} onClick={() => (fx.tap(), set({ speed: v }))}>
            {v === 1 ? 'حقيقي' : `×${v}`}
          </button>
        ))}
      </div>

      <h4>الصوت والاهتزاز</h4>
      <button className="sw" onClick={() => setMuted(!isMuted())}>
        <span className="row gap-8">
          {isMuted() ? <VolumeX size={18} /> : <Volume2 size={18} />}
          <span className="k">أصوات</span>
        </span>
        <Toggle on={!isMuted()} />
      </button>
      <button className="sw" onClick={() => (setHaptics(!hapticsEnabled()), fx.select())}>
        <span className="row gap-8">
          <Vibrate size={18} />
          <span className="stack">
            <span className="k">اهتزاز</span>
            <span className="d">بيشتغل على أندرويد. آيفون مش بيسمح بيه من المتصفح.</span>
          </span>
        </span>
        <Toggle on={hapticsEnabled()} />
      </button>

      <h4> </h4>
      <button className="btn secondary md" onClick={() => (act.restart(), onClose?.())}>
        <RotateCcw size={18} /> ابدأ من الأول
      </button>
    </div>
  )
}
