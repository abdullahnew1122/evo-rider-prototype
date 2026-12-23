import React from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Phone, MessageCircle, Share2, Flag, Star, WifiOff, Clock3, CheckCircle2, Navigation, RotateCcw, XCircle } from 'lucide-react'
import { Sheet, Button, Chip, IconButton, useApp } from '../ui.jsx'
import { CAPTAIN, fmtPrice, fmtTime, fmtClock, FREE_WAIT_SEC, WAIT_FEE_PER_MIN } from '../data.js'
import { finalPrice, minutesAr, payOf, tripMinutes, typeOf } from '../logic.js'
import { lineLength } from '../geo.js'

export function CaptainCard({ onCall, onChat, unread }) {
  return (
    <div className="captain-card">
      <div className="row gap-12">
        <img className="avatar" src={CAPTAIN.avatar} alt="" />
        <div className="grow stack">
          <span className="body-lg">{CAPTAIN.name}</span>
          <span className="body-sm row gap-4" style={{ color: 'var(--text-on-brand-muted)' }}>
            <Star size={14} fill="var(--rating-filled)" color="var(--rating-filled)" /> {CAPTAIN.rating} · {CAPTAIN.trips} مشوار
          </span>
        </div>
        {onChat && (
          <span style={{ position: 'relative' }}>
            <IconButton variant="brand" label="رسالة" onClick={onChat}>
              <MessageCircle size={20} />
            </IconButton>
            {unread > 0 && <span className="badge">{unread}</span>}
          </span>
        )}
        {onCall && (
          <IconButton variant="brand" label="اتصال" onClick={onCall}>
            <Phone size={20} />
          </IconButton>
        )}
      </div>
      <div className="sep" />
      <div className="row gap-12">
        <img className="car" src="/img/car-regular.png" alt="" />
        <div className="grow stack">
          <span className="body-lg">{CAPTAIN.car}</span>
          <span className="body-sm" style={{ color: 'var(--text-on-brand-muted)' }}>
            {CAPTAIN.color}
          </span>
        </div>
        <div className="plate">
          <div className="l">{CAPTAIN.plateLetters}</div>
          <div className="n num">{CAPTAIN.plateNumber}</div>
        </div>
      </div>
    </div>
  )
}

export function SafetyCode({ emph }) {
  return (
    <div className={`safety-code ${emph ? 'emph' : ''}`}>
      <div className="stack">
        <span className="body-lg">رمز الأمان</span>
        <span className="body-sm muted">قل الرمز للكابتن</span>
      </div>
      <div className="digits">
        {CAPTAIN.code.split('').map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
    </div>
  )
}

export default function TrackingSheet() {
  const { s, act } = useApp()
  if (s.phase === 'onTrip') return <OnTrip />
  if (s.phase === 'found') return <Found />

  const tr = s.trip
  const remaining = Math.max(0, tr.dur - (s.tripT - tr.start))
  const arrived = !!tr.arrivedAt
  const mins = Math.max(1, Math.ceil(remaining / 60))
  const progress = Math.min(1, 1 - remaining / tr.total)
  const km = Math.max(0.1, (lineLength(tr.coords) * (remaining / tr.dur)) / 1000).toFixed(1)
  const etaClock = fmtTime(s.clock + remaining)
  const price = finalPrice(s)
  const weakSec = s.scen.weakNet && s.weakSince ? Math.round((Date.now() - s.weakSince) / 1000) : 0
  const waitSec = arrived ? s.tripT - tr.arrivedAt : 0
  const freeLeft = FREE_WAIT_SEC - waitSec
  const fee = freeLeft < 0 ? Math.ceil(-freeLeft / 60) * WAIT_FEE_PER_MIN : 0

  return (
    <Sheet id="tracking">
      <div className="scroll stack gap-12">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={arrived ? 'arrived' : mins} className="h2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
            {arrived ? 'الكابتن وصل' : `الكابتن بيوصلك خلال ${minutesAr(mins)}`}
          </motion.div>
        </AnimatePresence>

        {!arrived && s.tripT - tr.start < 60 && !tr.late && <EtaUpdate quoted={typeOf(s.rideType).eta} now={Math.round(tr.dur / 60)} compact />}

        {!arrived && (
          <>
            <div className="row between gap-8">
              <span className="body-md muted num">
                {km} كم · يوصل {etaClock} م
              </span>
              {s.scen.weakNet ? (
                <Chip variant="highlight" className="sm">
                  <WifiOff size={14} /> آخر تحديث من {weakSec} ث
                </Chip>
              ) : tr.late ? (
                <Chip variant="danger" className="sm">
                  <Clock3 size={14} /> متأخر
                </Chip>
              ) : (
                <Chip variant="success" className="sm">
                  <span className="dot" /> في الطريق لك
                </Chip>
              )}
            </div>
            <div className="progress">
              <span className="fill" style={{ width: `${progress * 100}%` }} />
              <span className="knob" style={{ insetInlineStart: `calc(${progress * 100}% - 6px)` }} />
            </div>
          </>
        )}

        <AnimatePresence initial={false}>
          {s.scen.weakNet && !arrived && (
            <motion.div key="weak" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <div className="banner info">
                <WifiOff size={20} />
                <span className="grow">النت ضعيف. نعرض لك آخر مكان وصلنا للكابتن، واللوحة ورمز الأمان مثل ما هم.</span>
              </div>
            </motion.div>
          )}
          {tr.late && !arrived && (
            <motion.div key="late" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <div className="banner warn">
                <Clock3 size={20} />
                <span className="grow">الكابتن تأخر عن موعده. الوقت الجديد {etaClock} م، وتقدر تلغي مجانًا الحين.</span>
              </div>
            </motion.div>
          )}
          {arrived && (
            <motion.div key="arrived" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              {freeLeft > 0 ? (
                <div className="banner success">
                  <CheckCircle2 size={20} color="var(--icon-success)" />
                  <span className="grow">الكابتن في انتظارك عند {tr.meetName}</span>
                  <span className="body-md-m num">مجانًا {fmtClock(freeLeft / 1)}</span>
                </div>
              ) : (
                <div className="banner warn">
                  <Clock3 size={20} />
                  <span className="grow">بدأ احتساب الانتظار: {fmtPrice(WAIT_FEE_PER_MIN)} للدقيقة</span>
                  <span className="body-md-m num">+{fmtPrice(fee)}</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {arrived && <SafetyCode emph />}
        <CaptainCard onCall={act.startCall} onChat={() => act.openSheet('chat')} unread={s.unread} />
        {!arrived && <SafetyCode />}
        {arrived && <div className="note plain">المشوار يبدأ لما يدخّل الكابتن رمز الأمان</div>}

        <div className="row gap-12">
          <Button kind="secondary" size="md" onClick={() => act.openSheet('share')}>
            <Share2 size={18} /> شارك المشوار
          </Button>
          <Button kind="secondary" size="md" onClick={() => act.openSheet('report')}>
            <Flag size={18} /> بلاغ
          </Button>
        </div>
        <div className="row between gap-8" style={{ minHeight: 32 }}>
          <button className="body-sm muted ellipsis" style={{ textAlign: 'start' }} onClick={() => act.openSheet('tripDetails')}>
            {s.dest?.short} · {fmtPrice(price)} · {payOf(s.payment).name}
          </button>
          <button className="body-md-m danger row gap-8" style={{ flex: 'none' }} onClick={() => act.askCancel('trip')}>
            <XCircle size={16} /> إلغاء المشوار
          </button>
        </div>
      </div>
    </Sheet>
  )
}

// The confirm screen quotes the ride type's ETA (3 min for Regular). Once a
// captain accepts, the ETA comes from where that captain really is, so say
// plainly that it changed, with the same number the tracking screen shows.
function EtaUpdate({ quoted, now, compact }) {
  if (!quoted || quoted === now) return null
  return (
    <motion.div className={`eta-update ${compact ? 'compact' : ''}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
      <Clock3 size={16} />
      <span className="grow">{`اتحدّث وقت الوصول من ${quoted} لـ ${now} دقايق حسب مكان الكابتن الحين`}</span>
    </motion.div>
  )
}

function Found() {
  const { s, act } = useApp()
  const quoted = typeOf(s.rideType).eta
  const capMin = Math.round((s.trip?.dur ?? 240) / 60)
  return (
    <Sheet id="found">
      <div className="stack gap-12">
        <motion.div className="row gap-12" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14, delay: 0.15 }} style={{ display: 'grid', placeItems: 'center', width: 48, height: 48, borderRadius: 24, background: 'var(--bg-success-subtle)', flex: 'none' }}>
            <CheckCircle2 size={26} color="var(--icon-success)" />
          </motion.span>
          <div className="stack">
            <span className="h2" style={{ fontSize: 24, lineHeight: '36px' }}>
              أبشر، الكابتن قبل طلبك
            </span>
            <span className="body-md muted">{`${CAPTAIN.name} بيوصلك خلال ${minutesAr(capMin)}`}</span>
          </div>
        </motion.div>
        <EtaUpdate quoted={quoted} now={capMin} />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <CaptainCard />
        </motion.div>
        <SafetyCode />
        <Button onClick={act.track}>
          <Navigation size={20} /> تابع الكابتن
        </Button>
        <div className="row between gap-8" style={{ minHeight: 32 }}>
          <button className="body-md-m row gap-8" onClick={() => act.openSheet('report')}>
            <Flag size={16} /> بلاغ
          </button>
          <button className="body-md-m danger row gap-8" style={{ flex: 'none' }} onClick={() => act.askCancel('trip')}>
            <XCircle size={16} /> إلغاء المشوار
          </button>
        </div>
      </div>
    </Sheet>
  )
}

function OnTrip() {
  const { s, act } = useApp()
  const mins = tripMinutes(s)
  return (
    <Sheet id="ontrip">
      <div className="stack gap-12">
        <div className="stack">
          <span className="h2">بدأ المشوار</span>
          <span className="body-md muted">
            في الطريق إلى {s.dest?.name} · توصل {fmtTime(s.clock + mins * 60)} م
          </span>
        </div>
        <CaptainCard />
        <div className="row gap-12">
          <Button kind="secondary" size="md" onClick={() => act.openSheet('share')}>
            <Share2 size={18} /> شارك المشوار
          </Button>
          <Button kind="secondary" size="md" onClick={() => act.openSheet('safety')}>
            الأمان
          </Button>
        </div>
        <div className="note plain">مشوار سعيد. كذا خلصت الشاشات المطلوبة في التمرين.</div>
        <Button onClick={() => act.restart()}>
          <RotateCcw size={20} /> جرّب الفلو من البداية
        </Button>
      </div>
    </Sheet>
  )
}
