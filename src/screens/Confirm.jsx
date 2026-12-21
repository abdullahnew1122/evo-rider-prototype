import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Clock, Lock, Zap, CreditCard, Tag, User, Banknote, NotebookPen } from 'lucide-react'
import { Sheet, Button, Chip, useApp } from '../ui.jsx'
import { RIDE_TYPES, fmtPrice, fmtClock, PROMOS } from '../data.js'
import { finalPrice, rawPrice, typeOf, payOf, prefOf } from '../logic.js'
import { fx } from '../feedback.js'

function useLockLeft(lockEnd) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [])
  return lockEnd ? Math.max(0, (lockEnd - now) / 1000) : 0
}

export default function ConfirmSheet() {
  const { s, act } = useApp()
  const type = typeOf(s.rideType)
  const price = finalPrice(s)
  const raw = rawPrice(s)
  const left = useLockLeft(s.lockEnd)
  const pay = payOf(s.payment)
  const pref = prefOf(s.captainPref)

  return (
    <Sheet id="confirm">
      <div className="scroll stack gap-12">
        <div className="row between">
          <div className="h2">اختر مشوارك</div>
          <button className="link" onClick={() => act.openSheet('fare')}>
            تفاصيل السعر
          </button>
        </div>

        <div className="row gap-12">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={price} className="h1 num" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.25 }}>
              {fmtPrice(price)}
            </motion.div>
          </AnimatePresence>
          {s.promo && <s className="body-lg muted num">{fmtPrice(raw)}</s>}
          <Chip>
            <Clock size={16} /> {type.eta} د
          </Chip>
        </div>

        <div className="chips">
          <Chip className="num" onClick={() => act.toast(`هالسعر ثابت لين ${fmtClock(left)} حتى لو زاد الطلب`, 'info')}>
            <Lock size={16} /> السعر ثابت لمدة <span className="num" style={{ minWidth: 30 }}>{fmtClock(left)}</span>
          </Chip>
          <Chip onClick={() => act.openSheet('demand')}>
            <Zap size={16} /> الطلب عالي، والسعر زايد شوي
          </Chip>
        </div>

        <div className="stack gap-8">
          {RIDE_TYPES.map((t, i) => {
            const sel = t.id === s.rideType
            const p = finalPrice(s, t.id)
            const r = rawPrice(s, t.id)
            return (
              <motion.button
                key={t.id}
                className={`ride-card ${sel ? 'selected' : ''}`}
                onClick={() => act.chooseType(t.id)}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * i, type: 'spring', stiffness: 400, damping: 32 }}
                whileTap={{ scale: 0.98 }}
              >
                <img src={t.img} alt="" />
                <span className="txt stack">
                  <span className="body-lg row">
                    {t.name}
                    {t.id === s.lastType && !sel && <span className="tag">آخر اختيار لك</span>}
                  </span>
                  <span className="body-md muted">
                    {t.eta} د · {t.seats} مقاعد
                  </span>
                </span>
                <span className="price num">
                  {s.promo && <s>{fmtPrice(r)}</s>}
                  {fmtPrice(p)}
                </span>
              </motion.button>
            )
          })}
        </div>

        <div className="chips">
          <Chip onClick={() => act.openSheet('payment')}>
            {s.payment === 'cash' ? <Banknote size={16} /> : <CreditCard size={16} />} {pay.name}
          </Chip>
          <Chip variant={s.promo ? 'success' : ''} onClick={() => act.openSheet('promo')}>
            <Tag size={16} /> {s.promo ? `${PROMOS[s.promo].label} · ${PROMOS[s.promo].desc}` : 'كود خصم'}
          </Chip>
          <Chip onClick={() => act.openSheet('captain')}>
            {s.note ? <NotebookPen size={16} /> : <User size={16} />} {pref.name}
            {s.note ? ' · ملاحظة' : ''}
          </Chip>
        </div>
      </div>
      <div style={{ height: 12 }} />
      <Button onClick={act.request} loading={s.requesting} sound="tap">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={type.id + price} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
            اطلب {type.name} · {fmtPrice(price)}
          </motion.span>
        </AnimatePresence>
      </Button>
    </Sheet>
  )
}
