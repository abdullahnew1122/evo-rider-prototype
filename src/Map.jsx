import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MAP } from './data.js'

// The map is the real map image from the Figma file. The camera centers a world
// point inside the part of the screen that the bottom sheet leaves visible.
// Markers live in an unscaled overlay that moves with the same transform, so
// they keep their size while the image is zoomed.

export const MAP_TOP = 96

export default function MapView({ focus, zoom = MAP.zoom, visibleH, pannable, onPanStart, onPanEnd, paths = [], children, dim }) {
  const ref = useRef(null)
  const [vw, setVw] = useState(390)
  const [vh, setVh] = useState(844)
  const [drag, setDrag] = useState(null) // {sx, sy, ox, oy}
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [settled, setSettled] = useState(false)

  useLayoutEffect(() => {
    const el = ref.current
    const ro = new ResizeObserver(() => {
      setVw(el.clientWidth)
      setVh(el.clientHeight)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // after the first layout, turn transitions on
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 50)
    return () => clearTimeout(t)
  }, [])

  // reset manual offset when the focus changes from outside
  useEffect(() => {
    setOffset({ x: 0, y: 0 })
  }, [focus.x, focus.y])

  const W = MAP.w * zoom
  const H = MAP.h * zoom
  const visH = Math.max(160, visibleH ?? vh * 0.45)
  const baseX = vw / 2 - focus.x * zoom
  const baseY = (MAP_TOP + visH) / 2 - focus.y * zoom
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
  const tx = clamp(baseX + offset.x, vw - W, 0)
  const ty = clamp(baseY + offset.y, vh - H, 0)

  const centerOf = (x, y) => ({ x: (vw / 2 - x) / zoom, y: ((MAP_TOP + visH) / 2 - y) / zoom })

  function down(e) {
    if (!pannable) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ sx: e.clientX, sy: e.clientY, ox: offset.x, oy: offset.y, moved: false })
    onPanStart?.()
  }
  function move(e) {
    if (!drag) return
    const scale = ref.current.getBoundingClientRect().width / vw || 1
    const nx = drag.ox + (e.clientX - drag.sx) / scale
    const ny = drag.oy + (e.clientY - drag.sy) / scale
    setOffset({ x: nx, y: ny })
  }
  function up() {
    if (!drag) return
    setDrag(null)
    onPanEnd?.(centerOf(tx, ty))
  }

  const transform = `translate3d(${tx}px, ${ty}px, 0)`
  const anim = settled && !drag ? 'animate' : ''

  return (
    <div
      ref={ref}
      className={`map-viewport ${pannable ? 'pannable' : ''} ${drag ? 'dragging' : ''}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <div className={`map-layer ${anim}`} style={{ transform: `${transform} scale(${zoom})`, width: MAP.w, height: MAP.h }}>
        <img className="map-img" src={MAP.src} width={MAP.w} height={MAP.h} alt="" draggable={false} />
        <svg className="map-svg" width={MAP.w} height={MAP.h} viewBox={`0 0 ${MAP.w} ${MAP.h}`}>
          {paths.map((p, i) => (
            <path
              key={p.key ?? i}
              d={p.d}
              fill="none"
              stroke={p.color ?? 'var(--map-destination)'}
              strokeWidth={(p.width ?? 6) / zoom}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={p.dash}
              opacity={p.opacity ?? 1}
              style={p.style}
              pathLength={p.draw ? 1 : undefined}
              className={p.draw ? 'draw' : p.className}
            />
          ))}
        </svg>
      </div>
      <div className={`map-layer ${anim}`} style={{ transform, width: W, height: H }}>
        {typeof children === 'function' ? children((pt) => ({ left: pt.x * zoom, top: pt.y * zoom, transition: settled ? 'left 900ms var(--ease), top 900ms var(--ease)' : 'none' })) : children}
      </div>
      <div className={`map-scrim ${dim ? 'on' : ''}`} />
    </div>
  )
}
