import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import {
  MapPin, X, CreditCard, Banknote, Check, AlertCircle, Zap, Tag, Wallet, Send, Copy, Share2, ShieldCheck, PhoneCall,
  Flag, BadgeCheck, Car, Pencil, Mic, MicOff, Volume2, PhoneOff, CircleSlash, CheckCircle2, Clock, Info, Lock,
} from 'lucide-react'
import { Button, Chip, IconButton, PlaceRow, Radio, Toggle, useApp, Frozen } from '../ui.jsx'
import {
  PAYMENTS, PROMOS, CAPTAIN_PREFS, CAPTAIN, CANCEL_REASONS_SEARCH, CANCEL_REASONS_TRIP, REPORT_REASONS, CONTACTS,
  QUICK_REPLIES, cancelFee, CANCEL_POLICY, FREE_CANCEL_SEC, DEBT, fmtPrice, fmtClock, fmtTime, RIDE_TYPES,
} from '../data.js'
import { basePrice, discount, finalPrice, rawPrice, typeOf, payOf, tripMinutes, tripKm } from '../logic.js'
import { fx } from '../feedback.js'
import { tr } from '../i18n.js'
import { RouteSummary } from './Searching.jsx'

const LOCKED = ['permission', 'priceExpired', 'cancelResult']

export default function Overlays() {
  const { s, act } = useApp()
  const showPermission = s.phase === 'permission'
  const id = showPermission ? 'permission' : s.sheet
  const Body = id ? SHEETS[id] : null
  const dismiss = () => !LOCKED.includes(id) && !s.sheetData?.cancelling && act.closeSheet()
  return (
    <AnimatePresence>
      {Body && (
        <React.Fragment key={id}>
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: id === 'cancelReason' ? 0.12 : 0.36 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={dismiss}
          />
          <ModalSheet onDismiss={LOCKED.includes(id) ? null : dismiss}>
            <Frozen s={s}>
              <Body />
            </Frozen>
          </ModalSheet>
        </React.Fragment>
      )}
    </AnimatePresence>
  )
}

function ModalSheet({ children, onDismiss }) {
  const controls = useDragControls()
  return (
    <motion.div
      className="modal-sheet"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%', transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
      transition={{ type: 'spring', stiffness: 360, damping: 36 }}
      drag={onDismiss ? 'y' : false}
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.6 }}
      onDragEnd={(e, info) => {
        if (info.offset.y > 90 || info.velocity.y > 500) onDismiss?.()
      }}
    >
      <div style={{ padding: '0 0 4px', touchAction: 'none', cursor: onDismiss ? 'grab' : 'default' }} onPointerDown={(e) => onDismiss && controls.start(e)}>
        <div className="grabber" />
      </div>
      {children}
    </motion.div>
  )
}

function Head({ title, sub, onClose }) {
  return (
    <div className="modal-head">
      <div className="stack">
        <span className="title-lg">{title}</span>
        {sub && <span className="body-md muted">{sub}</span>}
      </div>
      {onClose && (
        <IconButton variant="sm" label="قفل" onClick={onClose} sound={null}>
          <X size={18} />
        </IconButton>
      )}
    </div>
  )
}

function Hero({ icon, tone = 'warm' }) {
  const bg = { warm: 'var(--bg-surface-warm)', success: 'var(--bg-success-subtle)', danger: '#fde7ea', warn: 'var(--bg-highlight-subtle)' }[tone]
  return (
    <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 16, delay: 0.08 }} style={{ display: 'grid', placeItems: 'center', width: 64, height: 64, borderRadius: 32, background: bg, marginBottom: 4 }}>
      {icon}
    </motion.span>
  )
}

// ---------------- sheets ----------------

function Permission() {
  const { act } = useApp()
  return (
    <div className="stack gap-12">
      <Hero icon={<MapPin size={30} color="var(--map-pickup)" />} tone="success" />
      <div className="title-lg">اسمح لإيفو يعرف موقعك</div>
      <div className="body-md muted">عشان نحدد مكان الركوب بدقة، ونقترح لك أقرب نقطة يقدر الكابتن يوصلها بسهولة.</div>
      <Button onClick={() => act.allowLocation(true)} sound={null}>
        اسمح بالموقع
      </Button>
      <Button kind="secondary" onClick={() => act.allowLocation(false)} sound={null}>
        مو الحين
      </Button>
    </div>
  )
}

function Fare() {
  const { s, act } = useApp()
  const raw = rawPrice(s)
  const disc = discount(raw, s.promo)
  const total = finalPrice(s)
  const net = raw / 1.15
  const vat = raw - net
  const demand = net - net / 1.1
  const preDemand = net - demand
  const baseFee = 6
  const dist = (preDemand - baseFee) * 0.62
  const time = preDemand - baseFee - dist
  const t = typeOf(s.rideType)
  const rows = [
    ['فتح العداد', baseFee],
    [`المسافة · ${tripKm(s)} كم`, dist],
    [`الوقت · ${tripMinutes(s)} د`, time],
    ['زيادة الطلب العالي (10%)', demand],
    ['ضريبة القيمة المضافة 15%', vat],
  ]
  return (
    <div className="stack gap-12">
      <Head title="تفاصيل السعر" sub={`${t.name} · ${s.pickup?.name} ← ${s.dest?.short}`} onClose={act.closeSheet} />
      <div className="stack gap-8">
        {rows.map(([k, v]) => (
          <div key={k} className="row between body-md">
            <span className="muted">{k}</span>
            <span className="num">{fmtPrice(v)}</span>
          </div>
        ))}
        {s.stops.length > 0 && <div className="body-sm muted">شامل {s.stops.length} وقفة</div>}
        {disc > 0 && (
          <div className="row between body-md" style={{ color: 'var(--icon-success)' }}>
            <span>خصم {s.promo}</span>
            <span className="num">−{fmtPrice(disc)}</span>
          </div>
        )}
        <div className="divider" />
        <div className="row between">
          <span className="body-lg-b">الإجمالي</span>
          <span className="title-md num">{fmtPrice(total)}</span>
        </div>
      </div>
      <div className="note card">
        <Lock size={16} /> هالسعر ثابت، وما يزيد لو الطريق زحمة
      </div>
      <Button kind="secondary" onClick={act.closeSheet} sound={null}>
        تمام
      </Button>
    </div>
  )
}

function Payment() {
  const { s, set, act } = useApp()
  const choose = (id) => {
    fx.select()
    set({ payment: id, sheetData: { ...s.sheetData, retryOk: s.sheetData?.fromFail && id !== s.payment } })
    setTimeout(() => {
      set({ sheet: null })
      if (s.sheetData?.fromFail && id !== s.payment) {
        act.toast(`غيّرنا الدفع إلى ${payOf(id).name}، اطلب مرة ثانية`)
      }
    }, 280)
  }
  return (
    <div className="stack gap-12">
      <Head title="طريقة الدفع" onClose={act.closeSheet} />
      <div className="stack gap-8">
        {PAYMENTS.map((p) => (
          <button key={p.id} className={`reason-row ${s.payment === p.id ? 'selected' : ''}`} onClick={() => choose(p.id)} style={{ minHeight: 64 }}>
            <span className="icon-btn sm" style={{ background: '#fff' }}>
              {p.card ? <CreditCard size={18} /> : <Banknote size={18} />}
            </span>
            <span className="grow stack">
              <span className="body-lg">{p.name}</span>
              <span className="body-sm muted">{p.sub}</span>
            </span>
            <Radio />
          </button>
        ))}
      </div>
      <div className="note plain">
        <Info size={14} /> مع الدفع الإلكتروني نحجز المبلغ مؤقتًا، وينخصم بعد المشوار
      </div>
    </div>
  )
}

function Promo() {
  const { s, set, act } = useApp()
  const [code, setCode] = useState('')
  const [state, setState] = useState('idle') // idle | loading | error | ok
  const inputRef = useRef(null)
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 300)
    return () => clearTimeout(t)
  }, [])
  const apply = () => {
    if (!code.trim()) return
    setState('loading')
    setTimeout(() => {
      const c = code.trim().toUpperCase()
      if (PROMOS[c]) {
        setState('ok')
        fx.success()
        set({ promo: c })
        setTimeout(() => {
          set({ sheet: null })
          act.toast(`تطبّق ${PROMOS[c].desc}`)
        }, 800)
      } else {
        setState('error')
        fx.error()
      }
    }, 700)
  }
  if (s.promo)
    return (
      <div className="stack gap-12">
        <Head title="كود الخصم" onClose={act.closeSheet} />
        <div className="banner success">
          <Tag size={20} />
          <span className="grow">
            <b>{s.promo}</b> · {PROMOS[s.promo].desc}
          </span>
        </div>
        <Button
          kind="danger-soft"
          onClick={() => {
            set({ promo: null, sheet: null })
            act.toast('انشال كود الخصم', 'info')
          }}
        >
          احذف الكود
        </Button>
      </div>
    )
  return (
    <div className="stack gap-12">
      <Head title="كود خصم" sub="اكتب الكود ونحدّث السعر على طول" onClose={act.closeSheet} />
      <motion.div className={`field plain ${state === 'error' ? 'error' : 'active'}`} animate={state === 'error' ? { x: [0, -8, 8, -5, 5, 0] } : {}} transition={{ duration: 0.4 }}>
        <Tag size={20} />
        <input
          ref={inputRef}
          value={code}
          onChange={(e) => (setCode(e.target.value), setState('idle'))}
          onKeyDown={(e) => e.key === 'Enter' && apply()}
          placeholder="مثلًا EVO10"
          style={{ direction: 'ltr', textAlign: 'right', textTransform: 'uppercase' }}
        />
        {state === 'ok' && <Check size={20} color="var(--icon-success)" />}
      </motion.div>
      <AnimatePresence mode="wait">
        {state === 'error' && (
          <motion.div key="e" className="body-md danger" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            هالكود غير صالح أو انتهت مدته
          </motion.div>
        )}
        {state === 'ok' && (
          <motion.div key="o" className="body-md" style={{ color: 'var(--icon-success)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            تطبّق الخصم، والسعر الجديد {fmtPrice(finalPrice({ ...s, promo: code.trim().toUpperCase() }))}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="body-sm muted">للتجربة: EVO10 أو WELCOME</div>
      <Button onClick={apply} loading={state === 'loading'} disabled={!code.trim() || state === 'ok'}>
        تطبيق
      </Button>
    </div>
  )
}

function CaptainPref() {
  const { s, set, act } = useApp()
  const [pref, setPref] = useState(s.captainPref)
  const [note, setNote] = useState(s.note)
  return (
    <div className="stack gap-12">
      <Head title="الكابتن وملاحظاتك" sub="الكابتن بيشوف اختيارك وملاحظتك قبل ما يقبل" onClose={act.closeSheet} />
      <div className="stack gap-8">
        {CAPTAIN_PREFS.map((p) => (
          <button key={p.id} className={`reason-row ${pref === p.id ? 'selected' : ''}`} onClick={() => (fx.select(), setPref(p.id))} style={{ minHeight: 60 }}>
            <Radio />
            <span className="grow stack">
              <span className="body-lg">{p.name}</span>
              <span className="body-sm muted">{p.sub}</span>
            </span>
          </button>
        ))}
      </div>
      <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="ملاحظة للكابتن (اختياري): مثلًا لابس جاكيت أزرق عند البوابة" maxLength={120} />
      <Button
        onClick={() => {
          set({ captainPref: pref, note: note.trim(), sheet: null })
          act.toast('انحفظ اختيارك')
        }}
        sound="confirm"
      >
        حفظ
      </Button>
    </div>
  )
}

function Demand() {
  const { act } = useApp()
  return (
    <div className="stack gap-12">
      <Hero icon={<Zap size={28} />} tone="warn" />
      <div className="title-lg">ليش السعر زايد شوي؟</div>
      <div className="body-md muted">فيه طلبات كثيرة حولك الحين والكباتن المتاحين أقل، فزاد السعر 10%. السعر اللي تشوفه ثابت لمدة 5 دقايق وما يتغير بعد ما تطلب.</div>
      <Button kind="secondary" onClick={act.closeSheet} sound={null}>
        فهمت
      </Button>
    </div>
  )
}

function PriceExpired() {
  const { s, act } = useApp()
  const oldP = finalPrice(s)
  const newP = finalPrice({ ...s, priceBump: s.priceBump + s.pendingBump })
  return (
    <div className="stack gap-12">
      <Hero icon={<Clock size={28} />} tone="warn" />
      <div className="title-lg">تحدّث السعر</div>
      <div className="body-md muted">مرّت 5 دقايق على السعر الثابت، فحسبناه من جديد حسب الطلب الحين. لازم توافق على السعر الجديد قبل ما تطلب.</div>
      <div className="row gap-12" style={{ alignItems: 'baseline' }}>
        <span className="h1 num">{fmtPrice(newP)}</span>
        <s className="body-lg muted num">{fmtPrice(oldP)}</s>
      </div>
      <Button onClick={act.acceptNewPrice} sound={null}>
        موافق على {fmtPrice(newP)}
      </Button>
      <Button kind="secondary" onClick={act.backToHome} sound={null}>
        رجوع
      </Button>
    </div>
  )
}

function Debt() {
  const { s, act } = useApp()
  const paying = s.sheetData?.paying
  return (
    <div className="stack gap-12">
      <Hero icon={<Wallet size={28} color="var(--text-danger)" />} tone="danger" />
      <div className="title-lg">عليك {fmtPrice(DEBT)} من مشوار سابق</div>
      <div className="body-md muted">لازم تسدد هالمبلغ قبل ما تطلب مشوار جديد. هذا باقي مشوار يوم 18 ديسمبر اللي اندفع كاش ناقص.</div>
      <div className="banner info">
        <CreditCard size={20} />
        <span className="grow">بينخصم من {payOf(s.payment === 'cash' ? 'apple' : s.payment).name}</span>
      </div>
      <Button onClick={act.payDebt} loading={paying} sound="tap">
        سدد {fmtPrice(DEBT)}
      </Button>
      <Button kind="secondary" onClick={act.closeSheet} disabled={paying} sound={null}>
        بعدين
      </Button>
    </div>
  )
}

function PayFail() {
  const { s, set, act } = useApp()
  const price = finalPrice(s)
  return (
    <div className="stack gap-12">
      <Hero icon={<AlertCircle size={30} color="var(--text-danger)" />} tone="danger" />
      <div className="title-lg">تعذّر الدفع</div>
      <div className="body-md muted">
        البنك رفض حجز {fmtPrice(price)} من {payOf(s.payment).name}. المشوار ما انطلب وما انخصم أي مبلغ.
      </div>
      <Button onClick={() => (fx.open(), set({ sheet: 'payment', sheetData: { fromFail: true } }))} sound={null}>
        غيّر طريقة الدفع
      </Button>
      <Button kind="secondary" onClick={() => (set({ sheet: null }), setTimeout(act.request, 200))} sound={null}>
        حاول مرة ثانية
      </Button>
    </div>
  )
}

function NoCaptain() {
  const { s, act } = useApp()
  const saver = RIDE_TYPES.find((t) => t.id === 'saver')
  return (
    <div className="stack gap-12">
      <Hero icon={<Car size={28} />} tone="warn" />
      <div className="title-lg">ما فيه كابتن {typeOf(s.rideType).name} متاح الحين</div>
      <div className="body-md muted">البحث طوّل؟ جرّب نوع أسرع فيه كباتن قريبين، أو انتظر ونعلمك أول ما نلقى كابتن.</div>
      <button className="ride-card" onClick={act.tryCheaper}>
        <img src={saver.img} alt="" />
        <span className="txt stack">
          <span className="body-lg">
            {saver.name} <span className="tag">أسرع الحين</span>
          </span>
          <span className="body-md muted">كابتن على بعد 2 د</span>
        </span>
        <span className="price num">{fmtPrice(finalPrice(s, 'saver'))}</span>
      </button>
      <Button onClick={act.tryCheaper} sound={null}>
        اطلب {saver.name} · {fmtPrice(finalPrice(s, 'saver'))}
      </Button>
      <Button kind="secondary" onClick={act.waitAndNotify} sound={null}>
        انتظر وعلّمني بإشعار
      </Button>
      <button className="body-md-m danger" style={{ padding: 8 }} onClick={() => act.askCancel('search')}>
        إلغاء الطلب
      </button>
    </div>
  )
}

function CancelReason() {
  const { s, act } = useApp()
  const { where, free, cancelling } = s.sheetData
  const reasons = where === 'trip' ? CANCEL_REASONS_TRIP : CANCEL_REASONS_SEARCH
  const [sel, setSel] = useState(null)
  const [other, setOther] = useState('')
  const isOther = sel === reasons.length - 1
  const valid = sel !== null && (!isOther || other.trim().length > 1)
  const freeLeft = where === 'trip' && s.trip ? FREE_CANCEL_SEC - (s.tripT - s.trip.acceptedAt) : 0
  const fee = cancelFee(finalPrice(s))
  return (
    <div className="stack gap-12">
      <div className="stack">
        <span className="h2">{where === 'trip' ? 'ليش تبي تلغي المشوار؟' : 'ليش تبي تلغي الطلب؟'}</span>
        <span className="body-md muted">اختر السبب عشان نكمّل الإلغاء</span>
      </div>
      {where === 'trip' &&
        (free ? (
          <div className="banner success">
            <CheckCircle2 size={20} color="var(--icon-success)" />
            <span className="grow">{s.trip?.late ? 'الإلغاء مجاني لأن الكابتن تأخر' : 'الإلغاء للحين مجاني'}</span>
            {!s.trip?.late && freeLeft > 0 && <span className="body-md-m num">{fmtClock(freeLeft)}</span>}
          </div>
        ) : (
          <div className="banner danger">
            <AlertCircle size={20} />
            <span className="grow">{`خلصت أول 3 دقايق، فبينخصم ${fmtPrice(fee)} رسوم إلغاء (10% من قيمة المشوار)`}</span>
          </div>
        ))}
      {where === 'trip' && <div className="body-sm muted">{CANCEL_POLICY}</div>}
      <div className="stack gap-8">
        {reasons.map((r, i) => (
          <button key={r} className={`reason-row ${sel === i ? 'selected' : ''}`} onClick={() => (fx.select(), setSel(i))}>
            <Radio />
            <span>{r}</span>
          </button>
        ))}
        <AnimatePresence>
          {isOther && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <textarea autoFocus className="textarea" style={{ minHeight: 64 }} value={other} onChange={(e) => setOther(e.target.value)} placeholder="اكتب السبب" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="btn-row">
        <Button kind="danger" disabled={!valid} loading={cancelling} onClick={() => act.confirmCancel(where, free, free ? 0 : fee)} sound="tap">
          {free ? 'أكّد الإلغاء' : `ألغِ بـ ${fmtPrice(fee)}`}
        </Button>
        <Button kind="secondary" onClick={act.closeSheet} disabled={cancelling} sound={null}>
          {where === 'trip' ? 'كمّل المشوار' : 'كمّل الطلب'}
        </Button>
      </div>
    </div>
  )
}

function CancelResult() {
  const { s, act } = useApp()
  const { where, free, fee = 0 } = s.sheetData
  return (
    <div className="stack gap-12" style={{ alignItems: 'center', textAlign: 'center' }}>
      <Hero icon={<CircleSlash size={28} />} tone="warm" />
      <div className="h2">{where === 'trip' ? 'انلغى المشوار' : 'انلغى طلبك'}</div>
      {free ? (
        <Chip variant="success">
          <span className="dot" /> بدون أي رسوم
        </Chip>
      ) : (
        <Chip variant="danger">{`انخصم ${fmtPrice(fee)} رسوم إلغاء`}</Chip>
      )}
      <div className="body-md muted">{s.payment !== 'cash' && free ? 'المبلغ اللي انحجز من بطاقتك بيرجع لك خلال دقايق.' : 'مشكور إنك قلت لنا السبب، هذا يساعدنا نتحسّن.'}</div>
      <Button onClick={() => act.afterCancel(false)} sound={null}>
        اطلب مرة ثانية
      </Button>
      <Button kind="secondary" onClick={() => act.afterCancel(true)} sound={null}>
        رجوع للرئيسية
      </Button>
    </div>
  )
}

function Chat() {
  const { s, set, act } = useApp()
  const [text, setText] = useState('')
  const listRef = useRef(null)
  useEffect(() => {
    set({ unread: 0 })
  }, [s.chat.length, set])
  useEffect(() => {
    listRef.current?.scrollTo({ top: 1e6, behavior: 'smooth' })
  }, [s.chat.length, s.typing])
  const send = (t) => {
    act.sendChat(t)
    setText('')
  }
  return (
    <div className="stack gap-8" style={{ minHeight: 460 }}>
      <div className="row gap-12">
        <img src={CAPTAIN.avatar} alt="" style={{ width: 40, height: 40, borderRadius: 20, objectFit: 'cover' }} />
        <div className="grow stack">
          <span className="body-lg-b">{CAPTAIN.name}</span>
          <span className="body-sm muted">رقمك مخفي · الرسايل داخل إيفو بس</span>
        </div>
        <IconButton variant="sm" label="اتصال" onClick={act.startCall}>
          <PhoneCall size={18} />
        </IconButton>
        <IconButton variant="sm" label="قفل" onClick={act.closeSheet} sound={null}>
          <X size={18} />
        </IconButton>
      </div>
      <div className="divider" />
      <div className="scroll grow" ref={listRef} style={{ maxHeight: 300 }}>
        <div className="chat-list">
          {s.chat.length === 0 && <div className="note plain" style={{ padding: 24 }}>أرسل للكابتن رسالة، أو اختر رد سريع</div>}
          {s.chat.map((m, i) => (
            <motion.div key={i} className={`bubble ${m.me ? 'me' : 'them'}`} initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
              {m.text}
              <span className="t num">{fmtTime(m.t)} م</span>
            </motion.div>
          ))}
          {s.typing && (
            <div className="typing">
              <i />
              <i />
              <i />
            </div>
          )}
        </div>
      </div>
      <div className="chips">
        {QUICK_REPLIES.map((q) => (
          <Chip key={q} className="sm" onClick={() => send(q)} sound={null}>
            {q}
          </Chip>
        ))}
      </div>
      <div className="row gap-8">
        <div className="field plain">
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send(text)} placeholder="اكتب رسالة" />
        </div>
        <button className="icon-btn" style={{ background: 'var(--bg-brand)', color: '#fff' }} onClick={() => send(text)} aria-label="أرسل" disabled={!text.trim()}>
          <Send size={20} style={{ transform: 'scaleX(-1)' }} />
        </button>
      </div>
    </div>
  )
}

function ShareTrip() {
  const { s, act } = useApp()
  const [sent, setSent] = useState({})
  const [copied, setCopied] = useState(false)
  const link = 'evo.sa/t/K4729'
  const copy = async () => {
    try {
      await navigator.clipboard.writeText('https://' + link)
    } catch (e) {
      /* clipboard can be blocked */
    }
    fx.copy()
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  const native = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'مشواري على إيفو', text: 'تابع مشواري على إيفو', url: 'https://' + link })
      } catch (e) {
        /* user closed */
      }
    } else copy()
  }
  return (
    <div className="stack gap-12">
      <Head title="شارك مشوارك" sub="اللي ترسل له يقدر يتابع الكابتن على الخريطة لين توصل" onClose={act.closeSheet} />
      <div className="row gap-8 suggest-pill" style={{ minHeight: 52 }}>
        <span className="num" style={{ direction: 'ltr' }}>
          {link}
        </span>
        <Chip variant={copied ? 'success' : 'brand'} className="sm" onClick={copy} sound={null}>
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'انتسخ' : 'انسخ'}
        </Chip>
      </div>
      <div className="stack">
        {CONTACTS.map((c) => (
          <PlaceRow
            key={c.id}
            icon={<span className="body-lg-b">{tr(c.name)[0]}</span>}
            title={c.name}
            sub={c.sub}
            end={
              <Chip
                variant={sent[c.id] ? 'success' : ''}
                onClick={() => {
                  if (sent[c.id]) return
                  fx.confirm()
                  setSent({ ...sent, [c.id]: true })
                }}
                sound={null}
              >
                {sent[c.id] ? (
                  <>
                    <Check size={14} /> انرسل
                  </>
                ) : (
                  'أرسل'
                )}
              </Chip>
            }
          />
        ))}
      </div>
      <Button kind="secondary" onClick={native}>
        <Share2 size={18} /> شارك بطريقة ثانية
      </Button>
    </div>
  )
}

function Safety() {
  const { s, set, act } = useApp()
  const [sos, setSos] = useState(false)
  return (
    <div className="stack gap-12">
      <Head title="مركز الأمان" sub="كل اللي تحتاجه لو حسيت إن فيه شي مو طبيعي" onClose={act.closeSheet} />
      <div className="banner success">
        <BadgeCheck size={20} color="var(--icon-success)" />
        <span className="grow">
          الكابتن موثّق: هوية ورخصة وسيارة. اللوحة <b className="num">{CAPTAIN.plateLetters} {CAPTAIN.plateNumber}</b>
        </span>
      </div>
      <PlaceRow icon={<Share2 size={20} />} title="شارك مشوارك" sub="مع أحد تثق فيه" onClick={() => (fx.open(), set({ sheet: 'share' }))} sound={null} />
      <PlaceRow icon={<Flag size={20} />} title="بلّغ عن مشكلة" sub="فريق الأمان يرد على طول" onClick={() => (fx.open(), set({ sheet: 'report' }))} sound={null} />
      <AnimatePresence mode="wait" initial={false}>
        {!sos ? (
          <motion.div key="a" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Button kind="danger" onClick={() => (fx.error(), setSos(true))} sound={null}>
              <PhoneCall size={20} /> اتصل بالطوارئ 911
            </Button>
          </motion.div>
        ) : (
          <motion.div key="b" className="stack gap-8" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="banner danger">
              <AlertCircle size={20} />
              <span className="grow">بنتصل على 911 ونرسل لهم مكانك وبيانات المشوار. هذا بروتوتايب، فما فيه مكالمة حقيقية بتطلع.</span>
            </div>
            <div className="btn-row">
              <Button
                kind="danger"
                size="md"
                onClick={() => {
                  setSos(false)
                  act.toast('في التطبيق الحقيقي، المكالمة تبدأ على طول', 'info')
                }}
              >
                إيه، اتصل
              </Button>
              <Button kind="secondary" size="md" onClick={() => setSos(false)}>
                رجوع
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Report() {
  const { act } = useApp()
  const [sel, setSel] = useState(null)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const isOther = sel === REPORT_REASONS.length - 1
  const valid = sel !== null && (!isOther || text.trim().length > 1)
  return (
    <div className="stack gap-12">
      <Head title="بلّغ عن مشكلة" sub="البلاغ يوصل لفريق الأمان، والكابتن ما بيعرف إنك بلّغت" onClose={act.closeSheet} />
      <div className="stack gap-8">
        {REPORT_REASONS.map((r, i) => (
          <button key={r} className={`reason-row ${sel === i ? 'selected' : ''}`} onClick={() => (fx.select(), setSel(i))}>
            <Radio />
            <span>{r}</span>
          </button>
        ))}
      </div>
      <textarea className="textarea" style={{ minHeight: 64 }} value={text} onChange={(e) => setText(e.target.value)} placeholder={isOther ? 'اكتب المشكلة' : 'تفاصيل زيادة (اختياري)'} />
      <Button
        disabled={!valid}
        loading={loading}
        onClick={() => {
          setLoading(true)
          setTimeout(() => {
            fx.confirm()
            act.closeSheet()
            act.toast('وصلنا بلاغك، وبنرد عليك خلال 24 ساعة')
          }, 900)
        }}
      >
        أرسل البلاغ
      </Button>
    </div>
  )
}

function TripDetails() {
  const { s, set, act } = useApp()
  const arrived = !!s.trip?.arrivedAt
  return (
    <div className="stack gap-12">
      <Head title="تفاصيل المشوار" onClose={act.closeSheet} />
      <div className="summary-card stack gap-12">
        <RouteSummary s={s} />
        <div className="divider" />
        <div className="facts">
          <div className="fact">
            <div className="k">نوع المشوار</div>
            <div className="v">{typeOf(s.rideType).name}</div>
          </div>
          <div className="fact">
            <div className="k">السعر</div>
            <div className="v num">{fmtPrice(finalPrice(s))}</div>
          </div>
          <div className="fact">
            <div className="k">الدفع</div>
            <div className="v">{payOf(s.payment).name}</div>
          </div>
          <div className="fact">
            <div className="k">مدة المشوار</div>
            <div className="v">{tripMinutes(s)} د</div>
          </div>
        </div>
      </div>
      <PlaceRow
        icon={<Pencil size={18} />}
        title="عدّل مكان الركوب"
        sub={arrived ? 'الكابتن وصل، ما تقدر تعدّله الحين' : 'قبل ما يوصل الكابتن. لو تغيّر السعر بتشوفه أول'}
        onClick={arrived ? () => (fx.error(), act.toast('الكابتن وصل خلاص', 'info')) : () => act.startPick('tripPickup')}
        sound={null}
      />
      <Button kind="danger-soft" onClick={() => (set({ sheet: null }), setTimeout(() => act.askCancel('trip'), 250))} sound={null}>
        ألغِ المشوار
      </Button>
    </div>
  )
}

function PickupPrice() {
  const { s, act } = useApp()
  const { place, delta } = s.sheetData
  const oldP = finalPrice(s)
  const newP = finalPrice({ ...s, pickupDelta: s.pickupDelta + delta })
  return (
    <div className="stack gap-12">
      <Hero icon={<MapPin size={28} color="var(--map-pickup)" />} tone="success" />
      <div className="title-lg">بيتغير السعر مع المكان الجديد</div>
      <div className="body-md muted">مكان الركوب الجديد ({place.name}) أبعد شوي عن الكابتن، فصار السعر {fmtPrice(newP)} بدل {fmtPrice(oldP)}.</div>
      <Button onClick={() => act.applyTripPickup(place, delta)} sound={null}>
        موافق على {fmtPrice(newP)}
      </Button>
      <Button kind="secondary" onClick={act.closeSheet} sound={null}>
        خلّني على المكان القديم
      </Button>
    </div>
  )
}

const SHEETS = {
  permission: Permission,
  fare: Fare,
  payment: Payment,
  promo: Promo,
  captain: CaptainPref,
  demand: Demand,
  priceExpired: PriceExpired,
  debt: Debt,
  payFail: PayFail,
  noCaptain: NoCaptain,
  cancelReason: CancelReason,
  cancelResult: CancelResult,
  chat: Chat,
  share: ShareTrip,
  safety: Safety,
  report: Report,
  tripDetails: TripDetails,
  pickupPrice: PickupPrice,
}

// ---------------- masked call ----------------
export function CallScreen() {
  const { s, act } = useApp()
  const [now, setNow] = useState(Date.now())
  const [mute, setMute] = useState(false)
  const [speaker, setSpeaker] = useState(false)
  useEffect(() => {
    fx.ring()
    const r = setInterval(() => {
      if (Date.now() - s.call.start < 3500) fx.ring()
    }, 1600)
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => (clearInterval(id), clearInterval(r))
  }, [s.call.start])
  const el = (now - s.call.start) / 1000
  const connected = el > 4
  return (
    <motion.div className="full call" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 34 }}>
      <motion.img className="avatar" src={CAPTAIN.avatar} alt="" animate={connected ? { scale: 1 } : { scale: [1, 1.06, 1] }} transition={connected ? {} : { repeat: Infinity, duration: 1.6 }} />
      <div className="title-lg" style={{ marginTop: 16 }}>
        {CAPTAIN.name}
      </div>
      <div className="body-md num" style={{ color: 'var(--text-on-brand-muted)' }}>
        {connected ? fmtClock(el - 4) : 'جاري الاتصال...'}
      </div>
      <div className="body-sm" style={{ color: 'var(--text-on-brand-muted)', marginTop: 8 }}>
        مكالمة عبر إيفو · رقمك ورقم الكابتن مخفية
      </div>
      <div className="controls">
        <div>
          <button className={`cbtn ${mute ? 'on' : ''}`} onClick={() => (fx.tap(), setMute(!mute))}>
            {mute ? <MicOff size={26} /> : <Mic size={26} />}
          </button>
          <div className="lbl">كتم</div>
        </div>
        <div>
          <button className="cbtn end" onClick={act.endCall}>
            <PhoneOff size={28} />
          </button>
          <div className="lbl">إنهاء</div>
        </div>
        <div>
          <button className={`cbtn ${speaker ? 'on' : ''}`} onClick={() => (fx.tap(), setSpeaker(!speaker))}>
            <Volume2 size={26} />
          </button>
          <div className="lbl">سماعة</div>
        </div>
      </div>
    </motion.div>
  )
}
