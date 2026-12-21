import React from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Lock, Info, Bell, Banknote } from 'lucide-react'
import { Sheet, Button, useApp } from '../ui.jsx'
import { fmtPrice } from '../data.js'
import { finalPrice, typeOf, payOf, prefOf } from '../logic.js'

export function RouteSummary({ s }) {
  return (
    <div className="stack">
      <div className="route-point">
        <span className="pt" />
        <span className="body-md-m ellipsis">{s.pickup?.name}</span>
      </div>
      {s.stops.map((st, i) => (
        <div key={st.id} className="route-point">
          <span className="pt stop" />
          <span className="body-md ellipsis">
            <span className="muted">محطة {i + 1}: </span>
            {st.name}
          </span>
        </div>
      ))}
      <div className="route-point">
        <span className="pt dest" />
        <span className="body-md-m ellipsis">{s.dest?.name}</span>
      </div>
    </div>
  )
}

export default function SearchingSheet() {
  const { s, act } = useApp()
  const price = finalPrice(s)
  const pay = payOf(s.payment)
  const card = s.payment !== 'cash'
  return (
    <Sheet id="searching">
      <div className="scroll stack gap-12">
        <div className="h2">
          {s.waitForNotify ? 'لسه بندوّر لك' : 'نبحث لك عن أقرب كابتن'}
          <span className="dots" />
        </div>
        <div className="progress loading">
          <span className="bar" />
        </div>
        <AnimatePresence>
          {s.waitForNotify && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <div className="banner info">
                <Bell size={20} />
                <span className="grow">هنبعتلك إشعار أول ما نلاقي كابتن. تقدر تقفل التطبيق براحتك.</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="summary-card stack gap-12">
          <RouteSummary s={s} />
          <div className="divider" />
          <div className="facts">
            <div className="fact">
              <div className="k">نوع الرحلة</div>
              <div className="v">{typeOf(s.rideType).name}</div>
            </div>
            <div className="fact">
              <div className="k">الدفع</div>
              <div className="v">{pay.name}</div>
            </div>
            <div className="fact">
              <div className="k">الكابتن</div>
              <div className="v">{prefOf(s.captainPref).name}</div>
            </div>
            <div className="fact">
              <div className="k">التكلفة</div>
              <div className="v num">{fmtPrice(price)}</div>
            </div>
          </div>
        </div>
        <div className="note card">
          {card ? <Lock size={16} /> : <Banknote size={16} />}
          <span>{card ? `حجزنا ${fmtPrice(price)} مؤقتًا على بطاقتك، وتتخصم بعد الرحلة` : `هتدفع ${fmtPrice(price)} كاش للكابتن في آخر الرحلة`}</span>
        </div>
        <div className="note plain">
          <Info size={16} />
          <span>الإلغاء مجاني قبل قبول الكابتن لطلبك</span>
        </div>
      </div>
      <div style={{ height: 12 }} />
      <Button kind="danger-soft" onClick={() => act.askCancel('search')}>
        إلغاء الطلب
      </Button>
    </Sheet>
  )
}
