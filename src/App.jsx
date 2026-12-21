import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ShieldCheck, LocateFixed, Settings2, CheckCircle2, Bell } from 'lucide-react'
import MapView, { MAP_TOP } from './Map.jsx'
import { AppCtx, IconButton, Frozen } from './ui.jsx'
import { fx, unlockAudio } from './feedback.js'
import {
  CURRENT, MEETING, PLACES, CAPTAIN, CAPTAIN_START, SEARCH_CARS, PRICE_LOCK_SEC, FREE_CANCEL_SEC,
  FREE_WAIT_SEC, addressAt, fmtTime,
} from './data.js'
import { bez, bezAngle, splitFrom, toD, chainD, bbox, dist, curveBetween } from './geo.js'
import { captainCurve, finalPrice, minutesAr, placeOf, tripMinutes } from './logic.js'
import HomeSheet from './screens/Home.jsx'
import PickSheet from './screens/Pick.jsx'
import ConfirmSheet from './screens/Confirm.jsx'
import SearchingSheet from './screens/Searching.jsx'
import TrackingSheet from './screens/Tracking.jsx'
import Overlays, { CallScreen } from './screens/Overlays.jsx'
import DemoPanel from './DemoPanel.jsx'

const TRIP_ETA = 240 // sim seconds from acceptance to arrival (4 min)

function initialState(scen = {}) {
  return {
    phase: 'splash',
    loc: null,
    pickup: CURRENT,
    pickupKind: 'current', // current | meeting | custom | none
    homeMode: 'default', // default | search
    searchFor: 'dest', // dest | stop
    query: '',
    pick: null, // { for, center, addr, moving }
    dest: null,
    stops: [],
    rideType: 'regular',
    lastType: 'regular',
    payment: 'apple',
    promo: null,
    captainPref: 'any',
    note: '',
    priceBump: 0,
    pendingBump: 0,
    pickupDelta: 0,
    lockEnd: 0,
    requesting: false,
    paidDebt: false,
    sheet: null,
    sheetData: {},
    searchStart: 0,
    searchNotified: false,
    waitForNotify: false,
    clock: 0, // sim seconds since 9:41 PM
    trip: null, // { curve, start, dur, total, acceptedAt, late, arrivedAt }
    tripT: 0, // sim seconds inside the trip
    weakSince: null,
    onTripStart: 0,
    call: false,
    chat: [],
    unread: 0,
    toast: null,
    push: null,
    speed: 6,
    scen: { denied: false, debt: false, payFail: false, noCaptain: false, late: false, weakNet: false, ...scen },
  }
}

export default function App() {
  const [s, setS] = useState(() => initialState())
  const sRef = useRef(s)
  sRef.current = s
  const set = useCallback((patch) => setS((p) => ({ ...p, ...(typeof patch === 'function' ? patch(p) : patch) })), [])
  const [sheetH, setSheetH] = useState(360)
  const phoneRef = useRef(null)
  const [phoneH, setPhoneH] = useState(844)
  const [fit, setFit] = useState({ scale: 1, panel: true })
  const scale = fit.scale
  const [demoOpen, setDemoOpen] = useState(false)

  // Always show the phone frame and scale it to the part of the screen that
  // is really visible (visualViewport leaves out mobile browser bars), so the
  // bottom actions never hide behind Chrome's address bar.
  useLayoutEffect(() => {
    const FW = 390 + 24
    const FH = 844 + 24
    const PANEL = 340 + 40
    const measure = () => {
      const vv = window.visualViewport
      const W = vv ? vv.width : window.innerWidth
      const H = vv ? vv.height : window.innerHeight
      const pad = W < 600 ? 10 : 24
      const fitH = (H - pad * 2) / FH
      const withPanel = Math.min(1, fitH, (W - pad * 2 - PANEL) / FW)
      const panel = W >= 900 && withPanel >= 0.6
      const s = panel ? withPanel : Math.min(1, fitH, (W - pad * 2) / FW)
      setFit({ scale: Math.max(0.3, s), panel })
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('orientationchange', measure)
    window.visualViewport?.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('orientationchange', measure)
      window.visualViewport?.removeEventListener('resize', measure)
    }
  }, [])
  // keep the page itself from scrolling (mobile browsers like to scroll focused inputs)
  useEffect(() => {
    const stop = () => window.scrollTo(0, 0)
    window.addEventListener('scroll', stop)
    return () => window.removeEventListener('scroll', stop)
  }, [])
  useLayoutEffect(() => {
    const el = phoneRef.current
    const ro = new ResizeObserver(() => setPhoneH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // ---------- helpers ----------
  const toastTimer = useRef(null)
  const toast = useCallback((text, icon = 'check') => {
    clearTimeout(toastTimer.current)
    set({ toast: { text, icon, id: Date.now() } })
    toastTimer.current = setTimeout(() => set({ toast: null }), 2600)
  }, [set])
  const pushTimer = useRef(null)
  const push = useCallback((title, body) => {
    clearTimeout(pushTimer.current)
    fx.notify()
    set({ push: { title, body, id: Date.now() } })
    pushTimer.current = setTimeout(() => set({ push: null }), 4200)
  }, [set])

  const openSheet = useCallback((sheet, sheetData = {}) => {
    fx.open()
    set({ sheet, sheetData })
  }, [set])
  const closeSheet = useCallback(() => {
    fx.close()
    set({ sheet: null, sheetData: {} })
  }, [set])

  // ---------- actions ----------
  const act = useMemo(() => {
    const a = {
      toast,
      push,
      openSheet,
      closeSheet,
      restart(scen) {
        set(initialState(scen ?? sRef.current.scen))
        setTimeout(() => set({ phase: 'permission' }), 1300)
      },
      allowLocation(ok) {
        if (ok) {
          fx.confirm()
          set({ loc: 'granted', phase: 'home', sheet: null, pickup: CURRENT, pickupKind: 'current' })
        } else {
          fx.tap()
          set({ loc: 'denied', phase: 'home', sheet: null, pickup: null, pickupKind: 'none' })
        }
      },
      enableLocation() {
        fx.confirm()
        set({ loc: 'granted', pickup: CURRENT, pickupKind: 'current' })
        toast('تفعّل الموقع وحددنا مكانك')
      },
      useMeeting() {
        fx.select()
        set({ pickup: MEETING, pickupKind: 'meeting' })
      },
      undoMeeting() {
        fx.tap()
        set({ pickup: CURRENT, pickupKind: 'current' })
      },
      startPick(forWhat) {
        const st = sRef.current
        let center
        if (forWhat === 'pickup' || forWhat === 'tripPickup') center = (forWhat === 'tripPickup' ? st.trip?.meet : st.pickup?.pos) ?? CURRENT.pos
        else center = st.dest?.pos ?? { x: (st.pickup?.pos ?? CURRENT.pos).x - 60, y: (st.pickup?.pos ?? CURRENT.pos).y - 80 }
        fx.open()
        set({
          pick: { for: forWhat, center, start: center, addr: addressAt(center), moving: false },
          homeMode: forWhat === 'tripPickup' ? st.homeMode : 'default',
          sheet: null,
        })
      },
      pickMoveStart() {
        set((p) => (p.pick ? { pick: { ...p.pick, moving: true } } : {}))
      },
      pickMoveEnd(center) {
        fx.drop()
        set((p) => (p.pick ? { pick: { ...p.pick, center, moving: false, resolving: true } } : {}))
        setTimeout(() => set((p) => (p.pick ? { pick: { ...p.pick, addr: addressAt(p.pick.center), resolving: false } } : {})), 450)
      },
      cancelPick() {
        fx.close()
        set({ pick: null })
      },
      confirmPick() {
        const st = sRef.current
        const pk = st.pick
        const place = { id: 'custom-' + Date.now(), name: pk.addr.name, sub: pk.addr.sub, short: pk.addr.name, pos: pk.center, base: 22 + Math.round(dist(pk.center, CURRENT.pos) / 30), min: 12 + Math.round(dist(pk.center, CURRENT.pos) / 25) }
        fx.confirm()
        if (pk.for === 'pickup') {
          set({ pickup: { ...place, sub: 'مكان ركوب حددته على الخريطة' }, pickupKind: 'custom', pick: null })
          toast('تحدد مكان الركوب')
        } else if (pk.for === 'dest') {
          set({ dest: place, pick: null, homeMode: 'default', query: '' })
        } else if (pk.for === 'stop') {
          set({ stops: [...st.stops, place], pick: null, homeMode: 'default', query: '' })
          toast('انضافت وقفة')
        } else if (pk.for === 'tripPickup') {
          const moved = dist(pk.center, st.trip.meet)
          if (moved < 6) {
            set({ pick: null })
            return
          }
          if (moved > 45) {
            set({ pick: null })
            openSheet('pickupPrice', { place: { ...place, sub: 'مكان ركوب جديد' }, delta: 2 })
          } else a.applyTripPickup({ ...place, sub: 'مكان ركوب جديد' }, 0)
        }
      },
      applyTripPickup(place, delta) {
        const st = sRef.current
        const tr = st.trip
        const t = Math.min(1, (st.tripT - tr.start) / tr.dur)
        const pos = bez(tr.curve, t)
        const remaining = Math.max(60, tr.dur - (st.tripT - tr.start) + Math.round(dist(place.pos, tr.meet) * 1.2))
        set({
          pick: null,
          sheet: null,
          pickup: place,
          pickupDelta: st.pickupDelta + delta,
          trip: { ...tr, curve: captainCurve(pos, place.pos), start: st.tripT, dur: remaining, total: tr.total + Math.max(0, remaining - (tr.dur - (st.tripT - tr.start))), meet: place.pos, meetName: place.name },
        })
        fx.confirm()
        toast('أرسلنا للكابتن مكان الركوب الجديد')
      },
      openSearch(forWhat = 'dest') {
        const st = sRef.current
        if (forWhat === 'stop' && st.stops.length >= 3) {
          fx.error()
          toast('تقدر تضيف لين 3 وقفات بس', 'info')
          return
        }
        if (forWhat === 'stop' && !st.dest) {
          fx.error()
          toast('حدد الوجهة أول، وبعدها أضف وقفة', 'info')
          return
        }
        fx.open()
        set({ homeMode: 'search', searchFor: forWhat, query: '' })
      },
      closeSearch() {
        fx.close()
        set({ homeMode: 'default', query: '' })
      },
      choosePlace(place) {
        const st = sRef.current
        fx.select()
        if (st.searchFor === 'stop' && st.homeMode === 'search') {
          set({ stops: [...st.stops, place], homeMode: 'default', query: '' })
          toast(`انضافت وقفة: ${place.short ?? place.name}`)
        } else {
          set({ dest: place, homeMode: 'default', query: '' })
        }
      },
      clearDest() {
        fx.tap()
        set({ dest: null, stops: [] })
      },
      removeStop(i) {
        fx.tap()
        set((p) => ({ stops: p.stops.filter((_, j) => j !== i) }))
      },
      toConfirm() {
        const st = sRef.current
        if (!st.dest) return
        if (!st.pickup) {
          fx.error()
          toast('حدد مكان الركوب أول', 'info')
          return
        }
        fx.confirm()
        set({ phase: 'confirm', rideType: st.lastType, lockEnd: Date.now() + PRICE_LOCK_SEC * 1000, pendingBump: 0 })
      },
      backToHome() {
        fx.close()
        set({ phase: 'home', sheet: null })
      },
      chooseType(id) {
        if (sRef.current.rideType === id) return
        fx.select()
        set({ rideType: id })
      },
      acceptNewPrice() {
        fx.confirm()
        set((p) => ({ priceBump: p.priceBump + p.pendingBump, pendingBump: 0, lockEnd: Date.now() + PRICE_LOCK_SEC * 1000, sheet: null }))
        toast('السعر الجديد ثابت لمدة 5 دقايق')
      },
      request() {
        const st = sRef.current
        if (st.scen.debt && !st.paidDebt) {
          fx.error()
          openSheet('debt')
          return
        }
        set({ requesting: true })
        const card = st.payment !== 'cash'
        setTimeout(() => {
          const cur = sRef.current
          if (cur.phase !== 'confirm') return
          if (card && cur.scen.payFail && !cur.sheetData?.retryOk) {
            fx.error()
            set({ requesting: false, sheet: 'payFail', sheetData: {} })
            return
          }
          fx.confirm()
          set({ requesting: false, phase: 'searching', lastType: cur.rideType, searchStart: Date.now(), searchNotified: false, waitForNotify: false, sheet: null })
        }, card ? 1400 : 700)
      },
      payDebt() {
        set({ sheetData: { paying: true } })
        setTimeout(() => {
          fx.success()
          set({ paidDebt: true, sheet: null, sheetData: {} })
          toast('تسدد المبلغ، وبنكمّل طلبك')
          setTimeout(() => a.request(), 700)
        }, 1300)
      },
      tryCheaper() {
        fx.select()
        set({ rideType: 'saver', lastType: 'saver', sheet: null, searchStart: Date.now() - 3000, searchNotified: true, waitForNotify: false })
        toast('حوّلنا طلبك على توفير')
      },
      waitAndNotify() {
        fx.confirm()
        set({ sheet: null, waitForNotify: true, searchStart: Date.now(), searchNotified: true })
        toast('بنرسل لك إشعار أول ما نلقى كابتن', 'bell')
      },
      found() {
        const st = sRef.current
        const meet = st.pickup.pos
        set({
          phase: 'found',
          sheet: null,
          tripT: 0,
          trip: { curve: captainCurve(CAPTAIN_START, meet), start: 0, dur: TRIP_ETA, total: TRIP_ETA, acceptedAt: 0, late: false, arrivedAt: null, meet, meetName: st.pickup.name },
        })
        if (st.waitForNotify) push('أبشر، لقينا لك كابتن', `${CAPTAIN.name} قبل طلبك وبيوصلك خلال ${minutesAr(4)}`)
        fx.success()
      },
      track() {
        fx.tap()
        set({ phase: 'tracking' })
      },
      askCancel(where) {
        const st = sRef.current
        let free = true
        if (where === 'trip') {
          const inWindow = st.tripT - (st.trip?.acceptedAt ?? 0) < FREE_CANCEL_SEC
          free = inWindow || st.trip?.late
        }
        openSheet('cancelReason', { where, free })
      },
      confirmCancel(where, free) {
        set({ sheetData: { ...sRef.current.sheetData, cancelling: true } })
        setTimeout(() => {
          fx.cancel()
          set({ sheet: 'cancelResult', sheetData: { where, free }, phase: where === 'search' ? 'confirm' : 'cancelled', trip: null, requesting: false, lockEnd: Date.now() + PRICE_LOCK_SEC * 1000 })
        }, 900)
      },
      afterCancel(goHome) {
        fx.tap()
        if (goHome) set({ phase: 'home', sheet: null, dest: null, stops: [], promo: null, pickupDelta: 0 })
        else set({ phase: 'confirm', sheet: null, lockEnd: Date.now() + PRICE_LOCK_SEC * 1000 })
      },
      sendChat(text) {
        if (!text.trim()) return
        fx.message()
        const now = sRef.current.clock
        set((p) => ({ chat: [...p.chat, { me: true, text, t: now }], typing: true }))
        const replies = ['أبشر، أنا جايك بالطريق', 'تمام، بنتظرك', 'زين، شايف المكان على الخريطة', 'أوكي، دقيقتين وأكون عندك']
        setTimeout(() => {
          const reply = text.includes('دقيقتين') ? 'ولا يهمك، خذ راحتك' : text.includes('البوابة') ? 'تمام، أنا رايح للبوابة الرئيسية' : replies[sRef.current.chat.length % replies.length]
          fx.message()
          set((p) => ({ chat: [...p.chat, { me: false, text: reply, t: p.clock }], typing: false, unread: p.sheet === 'chat' ? 0 : p.unread + 1 }))
        }, 1800)
      },
      startCall() {
        if (sRef.current.scen.weakNet) toast('النت ضعيف، ممكن المكالمة تنقطع', 'info')
        set({ call: { start: Date.now() }, sheet: null })
      },
      endCall() {
        fx.close()
        set({ call: false })
      },
      startOnTrip() {
        fx.success()
        set({ phase: 'onTrip', onTripStart: Date.now(), sheet: null })
        toast('الكابتن دخّل رمز الأمان، وبدأ المشوار')
      },
      arriveNow() {
        const st = sRef.current
        if (st.phase !== 'tracking' && st.phase !== 'found') return
        set((p) => ({ phase: 'tracking', tripT: p.trip.start + p.trip.dur }))
      },
      setScen(k, v) {
        set((p) => ({ scen: { ...p.scen, [k]: v }, ...(k === 'weakNet' ? { weakSince: v ? Date.now() : null } : {}) }))
        if (k === 'weakNet' && !v) toast('رجع النت، وبنحدّث مكان الكابتن')
      },
      expirePrice() {
        set({ lockEnd: Date.now() + 3000 })
      },
      jump(phase) {
        const st = sRef.current
        const base = { ...initialState(st.scen), speed: st.speed, phase: 'home', loc: 'granted' }
        const airport = placeOf('airport')
        if (phase === 'splash') return a.restart()
        if (phase === 'home') return set(base)
        const withDest = { ...base, dest: airport }
        if (phase === 'confirm') return set({ ...withDest, phase: 'confirm', lockEnd: Date.now() + PRICE_LOCK_SEC * 1000 })
        if (phase === 'searching') return set({ ...withDest, phase: 'searching', searchStart: Date.now() })
        const trip = { curve: captainCurve(CAPTAIN_START, CURRENT.pos), start: 0, dur: TRIP_ETA, total: TRIP_ETA, acceptedAt: 0, late: false, arrivedAt: null, meet: CURRENT.pos, meetName: CURRENT.name }
        if (phase === 'tracking') return set({ ...withDest, phase: 'tracking', trip, tripT: 8 })
        if (phase === 'arrived') return set({ ...withDest, phase: 'tracking', trip, tripT: TRIP_ETA })
        if (phase === 'onTrip') return set({ ...withDest, phase: 'onTrip', trip, tripT: TRIP_ETA, onTripStart: Date.now() })
      },
    }
    return a
  }, [set, toast, push, openSheet, closeSheet])

  // splash → permission
  useEffect(() => {
    const t = setTimeout(() => set((p) => (p.phase === 'splash' ? { phase: 'permission' } : {})), 1500)
    return () => clearTimeout(t)
  }, [set])

  // ---------- main clock ----------
  const lastTick = useRef(Date.now())
  const lastPing = useRef(0)
  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now()
      const dtReal = Math.min(1, (now - lastTick.current) / 1000)
      lastTick.current = now
      const st = sRef.current
      const fast = ['found', 'tracking', 'onTrip'].includes(st.phase)
      const patch = { clock: st.clock + dtReal * (fast ? st.speed : 1) }

      // price lock on the confirm screen
      if (st.phase === 'confirm' && !st.sheet && !st.requesting && st.lockEnd && now >= st.lockEnd) {
        patch.pendingBump = 2
        patch.sheet = 'priceExpired'
        patch.lockEnd = 0
        fx.notify()
      }

      // searching for a captain
      if (st.phase === 'searching' && !st.sheet) {
        const el = (now - st.searchStart) / 1000
        if (now - lastPing.current > 2200) {
          lastPing.current = now
          fx.ping()
        }
        const k = 6 / Math.max(1, st.speed) // faster demo speed = shorter search
        if (st.scen.noCaptain && !st.searchNotified && el > 8 * Math.min(1, k + 0.4)) {
          patch.sheet = 'noCaptain'
          patch.searchNotified = true
          fx.error()
        } else if (st.waitForNotify && el > 9) {
          setTimeout(() => act.found(), 0)
        } else if (!st.waitForNotify && (!st.scen.noCaptain || st.searchNotified) && el > 6.5 * Math.min(1, k + 0.4)) {
          setTimeout(() => act.found(), 0)
        }
      }

      // trip timeline
      if ((st.phase === 'found' || st.phase === 'tracking') && st.trip) {
        const weak = st.scen.weakNet
        let tripT = st.tripT + (weak ? 0 : dtReal * st.speed)
        let trip = st.trip
        const elapsed = tripT - trip.start
        // the captain gets late once, if that case is on
        if (st.scen.late && !trip.late && !trip.arrivedAt && elapsed > trip.dur * 0.45) {
          const t = elapsed / trip.dur
          const pos = bez(trip.curve, t)
          const remaining = trip.dur - elapsed + 180
          trip = { ...trip, late: true, curve: captainCurve(pos, trip.meet), start: tripT, dur: remaining, total: trip.total + 180 }
          fx.notify()
          setTimeout(() => toast('الكابتن تأخر، والإلغاء صار مجاني', 'info'), 0)
        }
        if (!trip.arrivedAt && tripT - trip.start >= trip.dur) {
          trip = { ...trip, arrivedAt: tripT }
          patch.phase = 'tracking'
          setTimeout(() => push('الكابتن وصل', `${CAPTAIN.name} في انتظارك · ${CAPTAIN.car} ${CAPTAIN.color} · ${CAPTAIN.plateNumber}`), 0)
        }
        if (trip.arrivedAt) {
          // wait timer runs even on a weak connection
          tripT = st.tripT + dtReal * st.speed
          if (tripT - trip.arrivedAt > FREE_WAIT_SEC + 90 && !st.sheet && !st.call) {
            setTimeout(() => act.startOnTrip(), 0)
          }
        }
        patch.tripT = tripT
        patch.trip = trip
      }
      set(patch)
    }, 250)
    return () => clearInterval(id)
  }, [set, act, toast, push])

  // ---------- derived map state ----------
  const visibleH = Math.max(180, phoneH - sheetH)
  const mapState = useMemo(() => deriveMap(s, visibleH), [s, visibleH])
  const showBack = !['splash', 'permission', 'onTrip'].includes(s.phase)

  function onBack() {
    if (s.pick) return act.cancelPick()
    if (s.sheet) return closeSheet()
    if (s.phase === 'home') {
      if (s.homeMode === 'search') return act.closeSearch()
      fx.tap()
      return toast('هذي أول خطوة في المشوار', 'info')
    }
    if (s.phase === 'confirm') return act.backToHome()
    if (s.phase === 'searching') {
      fx.tap()
      return toast('طلبك شغّال. تقدر تلغيه من الزر اللي تحت', 'info')
    }
    if (s.phase === 'cancelled') return act.afterCancel(true)
    fx.tap()
    toast('المشوار شغّال، تقدر تتابعه من هنا', 'info')
  }

  const ctx = { s, set, act, setSheetH, sheetH, visibleH, phoneH }
  const sheetKey = s.pick ? 'pick' : s.phase === 'home' ? `home-${s.homeMode}` : ['found', 'tracking'].includes(s.phase) ? 'tracking' : s.phase

  return (
    <AppCtx.Provider value={ctx}>
      <div className={`stage ${fit.panel ? '' : 'compact'}`} onPointerDown={unlockAudio}>
        <div className="phone-box" style={{ width: 414 * scale, height: 868 * scale }}>
        <div className="phone-wrap" style={{ left: 12 * scale, top: 12 * scale, transform: `scale(${scale})` }}>
          <div className="phone" ref={phoneRef}>
            <MapView
              focus={mapState.focus}
              zoom={mapState.zoom}
              visibleH={visibleH}
              pannable={!!s.pick}
              onPanStart={act.pickMoveStart}
              onPanEnd={act.pickMoveEnd}
              paths={mapState.paths}
              dim={s.sheet === 'cancelReason'}
            >
              {(at) => <MapOverlay s={s} at={at} m={mapState} />}
            </MapView>

            {s.pick && (
              <div className={`center-pin ${s.pick.for === 'pickup' || s.pick.for === 'tripPickup' ? '' : 'dest'} ${s.pick.moving ? 'lifted' : ''}`} style={{ top: (MAP_TOP + visibleH) / 2 + 4 }}>
                <div className="head" />
                <div className="stem" />
                <div className="shadow" />
              </div>
            )}

            <StatusBar s={s} onTime={() => setDemoOpen(true)} />

            {showBack && (
              <div className="map-actions">
                <IconButton variant="white" label="رجوع" onClick={onBack} sound={null}>
                  <ArrowRight size={20} />
                </IconButton>
                {['found', 'tracking'].includes(s.phase) && !s.pick ? (
                  <button className="floating-pill" onClick={() => act.openSheet('safety')}>
                    <span>الأمان</span>
                    <ShieldCheck size={20} />
                  </button>
                ) : s.pick && s.loc === 'granted' && s.pick.for !== 'tripPickup' ? (
                  <IconButton variant="white" label="موقعي" onClick={() => set((p) => ({ pick: { ...p.pick, center: CURRENT.pos, addr: addressAt(CURRENT.pos) } }))}>
                    <LocateFixed size={20} />
                  </IconButton>
                ) : (
                  <span />
                )}
              </div>
            )}

            <AnimatePresence mode="wait" initial={false}>
              {s.phase !== 'splash' && s.phase !== 'permission' && <SheetFor key={sheetKey} s={s} />}
            </AnimatePresence>

            <Overlays />

            <AnimatePresence>
              {s.call && <CallScreen key="call" />}
            </AnimatePresence>

            <AnimatePresence>
              {s.toast && (
                <motion.div
                  key={s.toast.id}
                  className="toast"
                  initial={{ opacity: 0, y: -16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                >
                  {s.toast.icon === 'bell' ? <Bell size={20} /> : s.toast.icon === 'info' ? <span style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--bg-progress)', flex: 'none' }} /> : <CheckCircle2 size={20} color="#7be0a0" />}
                  <span>{s.toast.text}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {s.push && (
                <motion.div
                  key={s.push.id}
                  className="push"
                  initial={{ y: -120 }}
                  animate={{ y: 0 }}
                  exit={{ y: -140 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  onClick={() => set({ push: null })}
                  drag="y"
                  dragConstraints={{ top: -100, bottom: 0 }}
                  onDragEnd={(e, i) => i.offset.y < -30 && set({ push: null })}
                >
                  <div className="app-ic">
                    <img src="/img/logo.png" alt="" />
                  </div>
                  <div className="grow">
                    <div className="row between">
                      <b className="body-md-m">{s.push.title}</b>
                      <span className="body-sm muted">الحين</span>
                    </div>
                    <div className="body-md">{s.push.body}</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {s.phase === 'splash' && (
                <motion.div key="splash" className="full splash" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                  <motion.img src="/img/logo.png" alt="EVO" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} />
                </motion.div>
              )}
            </AnimatePresence>

            <button className="demo-fab" aria-label="لوحة العرض" onClick={() => setDemoOpen(true)}>
              <Settings2 size={18} />
            </button>
            <AnimatePresence>
              {demoOpen && (
                <motion.div className="demo-mobile" key="demo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div style={{ flex: 1, background: '#0b0b3b55' }} onClick={() => setDemoOpen(false)} />
                  <motion.div initial={{ y: 300 }} animate={{ y: 0 }} exit={{ y: 400 }} transition={{ type: 'spring', stiffness: 320, damping: 34 }} style={{ display: 'contents' }}>
                    <DemoPanel onClose={() => setDemoOpen(false)} />
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="home-indicator" />
          </div>
        </div>
        </div>
        {fit.panel && (
          <div className="demo-panel desktop" style={{ maxHeight: 868 * scale }}>
            <DemoPanel />
          </div>
        )}
      </div>
    </AppCtx.Provider>
  )
}

function SheetFor({ s }) {
  let C = TrackingSheet
  if (s.pick) C = PickSheet
  else if (s.phase === 'home') C = HomeSheet
  else if (s.phase === 'confirm' || s.phase === 'cancelled') C = ConfirmSheet
  else if (s.phase === 'searching') C = SearchingSheet
  return (
    <Frozen s={s}>
      <C />
    </Frozen>
  )
}

function StatusBar({ s, onTime }) {
  const dark = s.phase === 'splash' || s.call
  return (
    <div className={`status-bar ${dark ? 'on-dark' : ''}`}>
      <span className="time num" onClick={onTime}>
        {fmtTime(s.clock)}
      </span>
      <span className="right">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" opacity={s.scen.weakNet ? 0.3 : 1} />
          <rect x="15" y="0" width="3" height="12" rx="1" opacity={s.scen.weakNet ? 0.3 : 1} />
        </svg>
        <span className="battery">
          <i />
        </span>
      </span>
    </div>
  )
}

// ---------- map content per phase ----------
function deriveMap(s, visibleH = 400) {
  const zoomFor = (pts) => {
    const b = bbox(pts)
    const availH = Math.max(80, visibleH - MAP_TOP - 50)
    const z = Math.min(1.15, 290 / Math.max(1, b.w), availH / Math.max(1, b.h))
    return { focus: { x: b.cx, y: b.cy }, zoom: Math.max(0.6, z) }
  }
  const pickupPos = s.pickup?.pos ?? CURRENT.pos
  let focus = pickupPos
  let zoom = 1.15
  const paths = []
  let car = null
  let markers = []

  if (s.pick) {
    focus = s.pick.center
    zoom = 1.15
    if (s.pick.for !== 'pickup' && s.pick.for !== 'tripPickup' && s.pickup) markers.push({ kind: 'pickup', pos: pickupPos })
    if (s.pick.for === 'tripPickup' && s.trip) {
      const t = Math.min(1, (s.tripT - s.trip.start) / s.trip.dur)
      car = { pos: bez(s.trip.curve, t), angle: bezAngle(s.trip.curve, t) }
    }
    return { focus, zoom, paths, car, markers }
  }

  if (s.phase === 'home') {
    if (s.pickup) markers.push({ kind: 'pickup', pos: pickupPos, label: s.pickupKind === 'meeting' ? MEETING.name : 'مكان الركوب', pulse: s.pickupKind === 'current' })
    if (s.pickupKind === 'current' && s.loc === 'granted') markers.push({ kind: 'meeting', pos: MEETING.pos })
    if (s.dest) {
      const pts = [pickupPos, ...s.stops.map((x) => x.pos), s.dest.pos]
      paths.push({ d: chainD(pts), opacity: 0.35, key: 'preview' })
      s.stops.forEach((st) => markers.push({ kind: 'stop', pos: st.pos }))
      markers.push({ kind: 'dest', pos: s.dest.pos, label: s.dest.short ?? s.dest.name })
      ;({ focus, zoom } = zoomFor(pts))
    }
    if (!s.pickup) focus = CURRENT.pos
  } else if (s.phase === 'confirm' || s.phase === 'cancelled') {
    const pts = [pickupPos, ...s.stops.map((x) => x.pos), s.dest?.pos ?? PLACES[0].pos]
    paths.push({ d: chainD(pts), key: 'route-' + (s.dest?.id ?? '') + s.stops.length, draw: true })
    markers.push({ kind: 'pickup', pos: pickupPos })
    s.stops.forEach((st) => markers.push({ kind: 'stop', pos: st.pos }))
    markers.push({ kind: 'dest', pos: pts[pts.length - 1], label: `${s.dest?.short ?? 'الوجهة'} · ${tripMinutes(s)} د` })
    ;({ focus, zoom } = zoomFor(pts))
  } else if (s.phase === 'searching') {
    markers.push({ kind: 'pickup', pos: pickupPos })
    focus = pickupPos
    zoom = 1.15
  } else if ((s.phase === 'found' || s.phase === 'tracking') && s.trip) {
    const tr = s.trip
    const t = Math.min(1, Math.max(0, (s.tripT - tr.start) / tr.dur))
    const pos = bez(tr.curve, t)
    car = { pos, angle: bezAngle(tr.curve, Math.min(0.99, t)) }
    if (!tr.arrivedAt) paths.push({ d: toD(splitFrom(tr.curve, t)), key: 'cap' })
    markers.push({ kind: 'pickup', pos: tr.meet, label: tr.arrivedAt ? 'الكابتن هنا' : tr.meetName, pulse: !!tr.arrivedAt })
    if (tr.arrivedAt) {
      car = { pos: { x: tr.meet.x + 16, y: tr.meet.y - 14 }, angle: bezAngle(tr.curve, 0.99) }
      focus = tr.meet
      zoom = 1.15
    } else ({ focus, zoom } = zoomFor([pos, tr.meet]))
    zoom = Math.min(zoom, 1.15)
  } else if (s.phase === 'onTrip') {
    const meet = s.trip?.meet ?? pickupPos
    const d = s.dest?.pos ?? PLACES[0].pos
    const c = curveBetween(meet, d, 0.16)
    const t = Math.min(0.92, (Date.now() - s.onTripStart) / 1000 / 90)
    const pos = bez(c, t)
    car = { pos, angle: bezAngle(c, Math.max(0.01, t)) }
    paths.push({ d: toD(splitFrom(c, t)), key: 'ontrip' })
    markers.push({ kind: 'dest', pos: d, label: s.dest?.short ?? 'الوجهة' })
    ;({ focus, zoom } = zoomFor([pos, d]))
  }
  return { focus, zoom, paths, car, markers }
}

function MapOverlay({ s, at, m }) {
  const searching = s.phase === 'searching'
  return (
    <>
      {searching && !s.pick && (
        <div className="rings" style={at(s.pickup?.pos ?? CURRENT.pos)}>
          <span className="static" />
          <span />
          <span />
          <span />
        </div>
      )}
      {searching &&
        SEARCH_CARS.map((c, i) => (
          <div key={i} className="car-top search-car" style={{ ...at(c), rotate: `${c.r}deg`, animationDelay: `${-i * 1.3}s`, animationDuration: `${5 + i}s` }} />
        ))}
      {m.markers.map((mk, i) => (
        <Marker key={mk.kind + i} mk={mk} style={at(mk.pos)} />
      ))}
      {m.car && <div className="car-top big" style={{ ...at(m.car.pos), rotate: `${m.car.angle + 90}deg`, transition: 'left 300ms linear, top 300ms linear, rotate 300ms linear' }} />}
    </>
  )
}

function Marker({ mk, style }) {
  if (mk.kind === 'meeting')
    return (
      <div className="marker" style={style}>
        <span style={{ position: 'absolute', left: -6, top: -6, width: 12, height: 12, borderRadius: 6, background: '#fff', border: '3px solid var(--map-pickup)' }} />
      </div>
    )
  return (
    <motion.div className={`marker ${mk.kind === 'dest' ? 'dest' : mk.kind === 'stop' ? 'stop' : ''} ${mk.pulse ? 'pulse' : ''}`} style={style} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}>
      <span className="halo" />
      <span className="dot" />
      {mk.label && <span className="callout" style={{ left: 0, top: 0 }}>{mk.label}</span>}
    </motion.div>
  )
}
