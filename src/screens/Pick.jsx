import React from 'react'
import { MapPin, Hand } from 'lucide-react'
import { Sheet, Button, PlaceRow, useApp } from '../ui.jsx'

const TITLES = {
  pickup: ['حرّك الخريطة لنقطة الالتقاط', 'تأكيد نقطة الالتقاط'],
  tripPickup: ['حرّك الخريطة للنقطة الجديدة', 'ابعت النقطة للكابتن'],
  dest: ['حرّك الخريطة لحد وجهتك', 'تأكيد الوجهة'],
  stop: ['حرّك الخريطة لمكان المحطة', 'تأكيد المحطة'],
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
          icon={<MapPin size={20} color={pk.for === 'pickup' || pk.for === 'tripPickup' ? 'var(--map-pickup)' : 'var(--map-destination)'} />}
          title={busy ? <span className="skel" style={{ display: 'inline-block', width: 170, height: 16 }} /> : pk.addr.name}
          sub={busy ? 'بنحدد العنوان...' : pk.addr.sub}
        />
        {pk.for === 'tripPickup' && <div className="note card">لو النقطة الجديدة أبعد، ممكن السعر يتغير وهتشوفه قبل ما نبعته للكابتن.</div>}
        <Button onClick={act.confirmPick} disabled={busy || unchanged} sound={null}>
          {cta}
        </Button>
      </div>
    </Sheet>
  )
}
