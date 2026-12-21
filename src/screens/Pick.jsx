import React from 'react'
import { MapPin, Hand } from 'lucide-react'
import { Sheet, Button, PlaceRow, PinGlyph, useApp } from '../ui.jsx'

const TITLES = {
  pickup: ['حرّك الخريطة وحدّد مكان الركوب', 'أكّد مكان الركوب'],
  tripPickup: ['حرّك الخريطة للمكان الجديد', 'أرسل المكان للكابتن'],
  dest: ['حرّك الخريطة وحدّد وجهتك', 'أكّد الوجهة'],
  stop: ['حرّك الخريطة وحدّد الوقفة', 'أكّد الوقفة'],
}

export default function PickSheet() {
  const { s, act } = useApp()
  const pk = s.pick
  const [title, cta] = TITLES[pk.for]
  const busy = pk.moving || pk.resolving
  const unchanged = pk.for === 'tripPickup' && pk.center === pk.start
  return (
    <Sheet id="pick">
      <div className="stack gap-12">
        <div className="row gap-8 between">
          <div className="title-lg">{title}</div>
          <span className="body-sm muted row gap-4">
            <Hand size={14} /> اسحب الخريطة
          </span>
        </div>
        <PlaceRow
          icon={pk.for === 'stop' ? <MapPin size={20} color="var(--map-destination)" /> : <PinGlyph kind={pk.for === 'dest' ? 'dest' : 'pickup'} />}
          tone={pk.for === 'stop' ? undefined : `pin ${pk.for === 'dest' ? 'dest' : 'pickup'}`}
          title={busy ? <span className="skel" style={{ display: 'inline-block', width: 170, height: 16 }} /> : pk.addr.name}
          sub={busy ? 'نحدد العنوان...' : pk.addr.sub}
        />
        {pk.for === 'tripPickup' && <div className="note card">لو المكان الجديد أبعد، ممكن يتغير السعر وبتشوفه قبل ما نرسله للكابتن.</div>}
        <Button onClick={act.confirmPick} disabled={busy || unchanged} sound={null}>
          {cta}
        </Button>
      </div>
    </Sheet>
  )
}
