import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Circle, Search, Plus, Home as HomeIc, Briefcase, Clock, X, MapPin, MapPinOff, Star, SearchX } from 'lucide-react'
import { Sheet, Button, Chip, PlaceRow, IconButton, useApp } from '../ui.jsx'
import { MEETING, PLACES } from '../data.js'
import { placeOf, searchPlaces } from '../logic.js'
import { fx } from '../feedback.js'

export default function HomeSheet() {
  const { s } = useApp()
  return s.homeMode === 'search' ? <SearchSheet /> : <DefaultSheet />
}

function DefaultSheet() {
  const { s, act } = useApp()
  const recents = PLACES.filter((p) => p.recent)
  const denied = s.loc === 'denied'

  return (
    <Sheet id="home">
      <div className="scroll stack gap-12">
        <div className="h2">مساء الخير، عبدالله</div>

        {s.pickup ? (
          <PlaceRow
            icon={<Circle size={10} strokeWidth={3} />}
            title={s.pickup.name}
            sub={s.pickup.sub}
            end={
              <Chip onClick={() => act.startPick('pickup')} sound={null}>
                تعديل
              </Chip>
            }
          />
        ) : (
          <PlaceRow
            icon={<MapPinOff size={20} />}
            title="حدد مكان الالتقاط"
            sub="حرّك الخريطة أو ابحث عن المكان"
            end={
              <Chip onClick={() => act.startPick('pickup')} sound={null}>
                حدد
              </Chip>
            }
          />
        )}

        <AnimatePresence mode="wait" initial={false}>
          {denied && !s.pickup ? (
            <motion.div key="denied" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <div className="banner warn">
                <MapPin size={20} />
                <span className="grow">الموقع مقفول. فعّله عشان نحدد مكانك بدقة ونقترح أقرب نقطة التقاء.</span>
                <Chip variant="brand" onClick={act.enableLocation} sound={null}>
                  فعّل
                </Chip>
              </div>
            </motion.div>
          ) : s.pickupKind === 'current' ? (
            <motion.button key="suggest" className="suggest-pill" onClick={act.useMeeting} whileTap={{ scale: 0.98 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <span className="ellipsis">أقرب نقطة: {MEETING.name} · {MEETING.distance}</span>
              <b>استخدمها</b>
            </motion.button>
          ) : s.pickupKind === 'meeting' ? (
            <motion.div key="used" className="suggest-pill" style={{ background: 'var(--bg-success-subtle)' }} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <span className="row gap-8">
                <span style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--icon-success)' }} />
                الكابتن هيقابلك عند {MEETING.name}
              </span>
              <button className="body-md-m" style={{ textDecoration: 'underline' }} onClick={act.undoMeeting}>
                تراجع
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="row gap-12">
          <button className={`field ${s.dest ? 'active' : ''}`} onClick={() => act.openSearch('dest')} style={{ textAlign: 'start' }}>
            <Search size={20} />
            <span className="grow ellipsis" style={{ fontSize: 18, fontWeight: 700 }}>
              {s.dest ? s.dest.name : 'إلى أين؟'}
            </span>
            {s.dest && (
              <span
                role="button"
                aria-label="امسح الوجهة"
                onClick={(e) => {
                  e.stopPropagation()
                  act.clearDest()
                }}
                style={{ display: 'grid', placeItems: 'center', width: 28, height: 28, borderRadius: 14, background: 'var(--bg-surface-warm)' }}
              >
                <X size={16} />
              </span>
            )}
          </button>
          <IconButton label="إضافة محطة" onClick={() => act.openSearch('stop')} sound={null}>
            <Plus size={22} />
          </IconButton>
        </div>

        <AnimatePresence initial={false}>
          {s.stops.map((st, i) => (
            <motion.div key={st.id} className="row gap-12" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <span className="route-point" style={{ paddingInlineStart: 18 }}>
                <span className="pt stop" />
              </span>
              <span className="grow stack">
                <span className="body-sm muted">محطة {i + 1}</span>
                <span className="body-md-m ellipsis">{st.name}</span>
              </span>
              <button aria-label="شيل المحطة" className="icon-btn sm" onClick={() => act.removeStop(i)}>
                <X size={16} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>

        <div className="row gap-8">
          <Chip onClick={() => act.choosePlace(placeOf('home'))} sound={null}>
            <HomeIc size={16} /> البيت
          </Chip>
          <Chip onClick={() => act.choosePlace(placeOf('work'))} sound={null}>
            <Briefcase size={16} /> الشغل
          </Chip>
        </div>

        <div className="stack">
          {recents.map((p, i) => (
            <React.Fragment key={p.id}>
              {i > 0 && <div className="divider" />}
              <PlaceRow icon={<Clock size={20} />} title={p.name} sub={p.sub} onClick={() => act.choosePlace(p)} sound={null} />
            </React.Fragment>
          ))}
        </div>
      </div>
      <div style={{ height: 12 }} />
      <Button onClick={act.toConfirm} disabled={!s.dest || !s.pickup} sound={null}>
        تأكيد الموقع
      </Button>
    </Sheet>
  )
}

function SearchSheet() {
  const { s, set, act } = useApp()
  const inputRef = useRef(null)
  const [loading, setLoading] = useState(false)
  const forStop = s.searchFor === 'stop'

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 350)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!s.query) return setLoading(false)
    setLoading(true)
    const t = setTimeout(() => setLoading(false), 380)
    return () => clearTimeout(t)
  }, [s.query])

  const results = useMemo(() => searchPlaces(s.query), [s.query])
  const saved = PLACES.filter((p) => p.saved)
  const recents = PLACES.filter((p) => p.recent)

  return (
    <Sheet id="search" className="tall">
      <div className="stack gap-12" style={{ minHeight: 560 }}>
        <div className="title-lg">{forStop ? `إضافة محطة ${s.stops.length + 1}` : 'إلى أين؟'}</div>
        <div className="field active plain">
          <Search size={20} />
          <input
            ref={inputRef}
            value={s.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder={forStop ? 'ابحث عن المحطة' : 'ابحث عن مكان أو عنوان'}
            enterKeyHint="search"
          />
          {s.query && (
            <button aria-label="امسح" onClick={() => (fx.tap(), set({ query: '' }))}>
              <X size={18} />
            </button>
          )}
        </div>

        <div className="scroll stack" style={{ maxHeight: 520 }}>
          <AnimatePresence mode="wait" initial={false}>
            {!s.query ? (
              <motion.div key="empty" className="stack" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <PlaceRow icon={<MapPin size={20} />} title="حدد على الخريطة" sub="حرّك الخريطة لحد المكان اللي عايزه" onClick={() => act.startPick(forStop ? 'stop' : 'dest')} sound={null} />
                <div className="body-sm muted" style={{ marginTop: 8 }}>المحفوظة</div>
                {saved.map((p) => (
                  <PlaceRow key={p.id} icon={p.saved === 'home' ? <HomeIc size={20} /> : <Briefcase size={20} />} title={p.name} sub={p.sub} onClick={() => act.choosePlace(p)} sound={null} />
                ))}
                <div className="body-sm muted" style={{ marginTop: 8 }}>الأخيرة</div>
                {recents.map((p) => (
                  <PlaceRow key={p.id} icon={<Clock size={20} />} title={p.name} sub={p.sub} onClick={() => act.choosePlace(p)} sound={null} />
                ))}
              </motion.div>
            ) : loading ? (
              <motion.div key="loading" className="stack gap-12" style={{ paddingTop: 8 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="row gap-12">
                    <span className="skel" style={{ width: 48, height: 48, borderRadius: 24 }} />
                    <span className="grow stack gap-8">
                      <span className="skel" style={{ width: '60%', height: 14 }} />
                      <span className="skel" style={{ width: '35%', height: 12 }} />
                    </span>
                  </div>
                ))}
              </motion.div>
            ) : results.length ? (
              <motion.div key="results" className="stack" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {results.map((p, i) => (
                  <motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <PlaceRow icon={<MapPin size={20} />} title={p.name} sub={`${p.sub} · ${p.km} كم`} onClick={() => act.choosePlace(p)} sound={null} />
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <motion.div key="none" className="stack gap-12" style={{ alignItems: 'center', textAlign: 'center', padding: '24px 8px' }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <span className="icon-btn" style={{ width: 64, height: 64 }}>
                  <SearchX size={28} />
                </span>
                <div className="title-md">مش لاقيين «{s.query}»</div>
                <div className="body-md muted">جرّب اسم تاني، أو حدد المكان بنفسك على الخريطة.</div>
                <Button kind="secondary" size="md" onClick={() => act.startPick(forStop ? 'stop' : 'dest')} sound={null}>
                  <MapPin size={20} /> حدد على الخريطة
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Sheet>
  )
}
