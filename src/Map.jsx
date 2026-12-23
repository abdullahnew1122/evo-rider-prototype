import React, { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { MAP_STYLE } from './data.js'
import { bounds } from './geo.js'
import { LANG, onLang } from './i18n.js'

// Real interactive map: MapLibre GL with free OpenStreetMap vector tiles
// (OpenFreeMap, no key). The camera keeps its subject inside the part of the
// screen that the bottom sheet leaves visible (map padding).

export const MAP_TOP = 104

maplibregl.setWorkerUrl(workerUrl)

const FALLBACK_STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#efece6' } }],
}

const PERSON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="#fff"><circle cx="10.5" cy="4.6" r="2.3"/><path d="M8.6 8.4h3.6c.5 0 .9.2 1.2.6l1.9-5.2a1 1 0 1 1 1.9.7l-2.4 6.6c-.2.5-.4.8-.8 1v3.4l.9 5.8a1.1 1.1 0 0 1-2.2.3L12 15.9h-.4l-.9 5.7a1.1 1.1 0 0 1-2.2-.3l.9-5.8v-4.2l-1.7 2.2a1 1 0 1 1-1.6-1.2l1.6-3.1c.2-.5.5-.8.9-.8z"/></svg>`
const FLAG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22V4"/><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" fill="#fff"/></svg>`

export const PIN_SVG = { pickup: PERSON, dest: FLAG }

function pinEl(kind, label) {
  const el = document.createElement('div')
  el.className = `geo-pin ${kind}`
  const icon = kind === 'pickup' ? PERSON : kind === 'dest' ? FLAG : ''
  el.innerHTML = `<span class="halo"></span><span class="pin-head">${icon}</span>${label ? `<span class="callout">${label}</span>` : ''}`
  return el
}

function simpleEl(cls, html = '') {
  const el = document.createElement('div')
  el.className = cls
  el.innerHTML = html
  return el
}

export default function MapView({ camera, padding, markers = [], route, routeKey, preview, car, rings, searchCars = [], interactive = true, onMoveStart, onMoveEnd, dim }) {
  const box = useRef(null)
  const mapRef = useRef(null)
  const [ready, setReady] = useState(0)
  const mk = useRef(new Map())
  const carRef = useRef(null)
  const ringRef = useRef(null)
  const searchRefs = useRef([])
  const cb = useRef({})
  cb.current = { onMoveStart, onMoveEnd }
  const drawn = useRef({ key: null })

  // create the map once
  const [noMap, setNoMap] = useState(false)
  useEffect(() => {
    let map
    try {
      map = new maplibregl.Map({
      container: box.current,
      style: MAP_STYLE,
      center: [camera.center?.lng ?? 46.6846, camera.center?.lat ?? 24.6981],
      zoom: camera.zoom ?? 15.5,
      attributionControl: false,
      pitchWithRotate: false,
      dragRotate: false,
      maxZoom: 18.5,
      minZoom: 6,
      })
    } catch (e) {
      // No WebGL (some in-app browsers, old phones, or WebGL turned off):
      // keep the prototype working on a plain map background.
      console.warn('Map unavailable:', e?.message)
      setNoMap(true)
      return
    }
    map.touchZoomRotate.disableRotation()
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-left')
    mapRef.current = map
    let loaded = false
    const fallback = () => {
      if (loaded) return
      loaded = true
      map.setStyle(FALLBACK_STYLE)
    }
    const timer = setTimeout(fallback, 9000)
    map.on('error', (e) => {
      if (!loaded && (e?.error?.status || /style|fetch|load/i.test(String(e?.error?.message)))) fallback()
    })
    map.on('style.load', () => {
      loaded = true
      clearTimeout(timer)
      arabicLabels(map)
      addLayers(map)
      setReady((n) => n + 1)
    })
    map.on('movestart', (e) => {
      if (e.originalEvent) cb.current.onMoveStart?.()
    })
    map.on('moveend', (e) => {
      if (e.originalEvent) {
        const c = map.getCenter()
        cb.current.onMoveEnd?.({ lng: c.lng, lat: c.lat })
      }
    })
    const offLang = onLang(() => {
      if (!map.isStyleLoaded()) return
      arabicLabels(map)
      if (map.getLayer('landmark-label')) map.setLayoutProperty('landmark-label', 'text-field', ['get', LANG === 'en' ? 'en' : 'ar'])
    })
    return () => {
      offLang()
      clearTimeout(timer)
      map.remove()
    }
  }, [])

  // camera
  const camKey = JSON.stringify(camera) + (padding?.bottom ?? '') + '|' + ready
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (camera.fit && camera.fit.length > 1) {
      const H = box.current?.clientHeight || 844
      const top = 60
      const bottom = Math.min((padding?.bottom ?? 300) + 44, H - top - 100)
      // fitBounds adds the map's own padding (left over from easeTo), so
      // work the camera out with that padding cleared, then animate to it.
      const zero = { top: 0, bottom: 0, left: 0, right: 0 }
      const cur = map.getPadding()
      map.setPadding(zero)
      const cam = map.cameraForBounds(bounds(camera.fit), { padding: { top, bottom, left: 64, right: 64 }, maxZoom: camera.maxZoom ?? 16 })
      map.setPadding(cur)
      if (cam) map.easeTo({ center: cam.center, zoom: cam.zoom, bearing: 0, padding: zero, duration: 1000 })
    } else if (camera.center) {
      map.easeTo({ center: [camera.center.lng, camera.center.lat], zoom: camera.zoom ?? map.getZoom(), padding, duration: 900 })
    }
  }, [camKey])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    interactive ? map.dragPan.enable() : map.dragPan.disable()
  }, [interactive])

  // route line, drawn progressively when it is new
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !map.getSource('route')) return
    const coords = route ? route.map((p) => [p.lng, p.lat]) : []
    const set = (c) => map.getSource('route')?.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: c.length > 1 ? c : [] }, properties: {} })
    map.setPaintProperty('route-line', 'line-opacity', preview ? 0.4 : 1)
    map.setPaintProperty('route-casing', 'line-opacity', preview ? 0 : 1)
    if (routeKey && drawn.current.key !== routeKey && coords.length > 1) {
      drawn.current.key = routeKey
      const start = performance.now()
      const step = (now) => {
        const t = Math.min(1, (now - start) / 900)
        const e = 1 - Math.pow(1 - t, 3)
        set(coords.slice(0, Math.max(2, Math.ceil(coords.length * e))))
        if (t < 1 && drawn.current.key === routeKey) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    } else if (drawn.current.key === routeKey || !routeKey) {
      set(coords)
    }
  }, [route, routeKey, ready, preview])

  // markers
  const mkKey = JSON.stringify(markers)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const keep = new Set()
    markers.forEach((m) => {
      const id = m.id
      keep.add(id)
      let rec = mk.current.get(id)
      const sig = `${m.kind}|${m.label || ''}|${m.pulse ? 1 : 0}|${m.n ?? ''}`
      if (rec && rec.sig !== sig) {
        rec.marker.remove()
        rec = null
      }
      if (!rec) {
        const el = m.kind === 'meeting' ? simpleEl('geo-meet') : m.kind === 'stop' ? simpleEl('geo-stop', `<span>${m.n ?? ''}</span>`) : pinEl(m.kind, m.label)
        if (m.pulse) el.classList.add('pulse')
        const marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([m.pos.lng, m.pos.lat]).addTo(map)
        rec = { marker, sig }
        mk.current.set(id, rec)
      } else rec.marker.setLngLat([m.pos.lng, m.pos.lat])
    })
    for (const [id, rec] of mk.current) {
      if (!keep.has(id)) {
        rec.marker.remove()
        mk.current.delete(id)
      }
    }
  }, [mkKey])

  // the captain's car
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (!car) {
      carRef.current?.remove()
      carRef.current = null
      return
    }
    if (!carRef.current) carRef.current = new maplibregl.Marker({ element: simpleEl('car-top big'), rotationAlignment: 'map' }).setLngLat([car.pos.lng, car.pos.lat]).addTo(map)
    carRef.current.setLngLat([car.pos.lng, car.pos.lat]).setRotation(car.bearing)
  }, [car?.pos.lng, car?.pos.lat, car?.bearing, !!car])

  // search rings + nearby captains
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    ringRef.current?.remove()
    ringRef.current = null
    searchRefs.current.forEach((m) => m.remove())
    searchRefs.current = []
    if (rings) ringRef.current = new maplibregl.Marker({ element: simpleEl('rings', '<span class="static"></span><span></span><span></span><span></span>') }).setLngLat([rings.lng, rings.lat]).addTo(map)
    searchCars.forEach((c, i) => {
      const el = simpleEl('car-top search-car')
      el.style.animationDelay = `${-i * 1.3}s`
      el.style.animationDuration = `${5 + i}s`
      searchRefs.current.push(new maplibregl.Marker({ element: el, rotationAlignment: 'map', rotation: c.r }).setLngLat([c.pos.lng, c.pos.lat]).addTo(map))
    })
  }, [rings?.lng, rings?.lat, searchCars.length])

  return (
    <div className="map-viewport">
      <div ref={box} className={`map-box ${noMap ? 'no-map' : ''}`}>{noMap && <TileMap camera={camera} padding={padding} />}</div>
      <div className={`map-scrim ${dim ? 'on' : ''}`} />
    </div>
  )
}

function arabicLabels(map) {
  const style = map.getStyle()
  for (const l of style.layers || []) {
    if (l.type === 'symbol' && l.layout && l.layout['text-field']) {
      try {
        map.setLayoutProperty(l.id, 'text-field', LANG === 'en' ? ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']] : ['coalesce', ['get', 'name:ar'], ['get', 'name']])
      } catch (e) {
        /* some layers keep their own label */
      }
    }
  }
}

// Well-known Riyadh landmarks, always labelled so the map reads like the city.
const LANDMARKS = [
  { ar: 'برج المملكة', en: 'Kingdom Centre', c: [46.6743, 24.7114] },
  { ar: 'برج الفيصلية', en: 'Al Faisaliah Tower', c: [46.6853, 24.6904] },
  { ar: 'رياض بارك', en: 'Riyadh Park', c: [46.6288, 24.756] },
  { ar: 'مستشفى الملك فيصل التخصصي', en: 'King Faisal Specialist Hospital', c: [46.6758, 24.6713] },
  { ar: 'جامعة الملك سعود', en: 'King Saud University', c: [46.6271, 24.7225] },
  { ar: 'النخيل مول', en: 'Al Nakheel Mall', c: [46.713, 24.769] },
  { ar: 'غرناطة مول', en: 'Granada Mall', c: [46.727, 24.7835] },
  { ar: 'حديقة الملك عبدالله', en: 'King Abdullah Park', c: [46.7378, 24.6655] },
  { ar: 'واجهة الرياض', en: 'Riyadh Front', c: [46.744, 24.828] },
  { ar: 'بوليفارد رياض سيتي', en: 'Boulevard Riyadh City', c: [46.603, 24.769] },
  { ar: 'مطار الملك خالد الدولي', en: 'King Khalid International Airport', c: [46.6988, 24.9576] },
]

function addLayers(map) {
  if (map.getSource('route')) return
  const layers = map.getStyle().layers || []
  const firstSymbol = layers.find((l) => l.type === 'symbol')?.id
  const font = layers.find((l) => l.type === 'symbol' && l.layout?.['text-font'])?.layout['text-font'] ?? ['Noto Sans Regular']

  // Street and place names: a little larger, with a clear halo, so they read on a phone.
  for (const l of layers) {
    if (l.type !== 'symbol' || !l.layout?.['text-field']) continue
    const sl = l['source-layer']
    try {
      if (sl === 'transportation_name') {
        map.setLayoutProperty(l.id, 'text-size', ['interpolate', ['linear'], ['zoom'], 12, 11, 15, 13, 17, 15])
        map.setPaintProperty(l.id, 'text-color', '#2b2d42')
        map.setPaintProperty(l.id, 'text-halo-color', '#ffffff')
        map.setPaintProperty(l.id, 'text-halo-width', 1.6)
      } else if (sl === 'poi') {
        map.setPaintProperty(l.id, 'text-halo-color', '#ffffff')
        map.setPaintProperty(l.id, 'text-halo-width', 1.4)
      }
    } catch (e) {
      /* a layer that doesn't take these keeps its own look */
    }
  }

  // The route sits under the labels, so street names stay readable on top of it.
  map.addSource('route', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [] }, properties: {} } })
  map.addLayer({ id: 'route-casing', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 10 } }, firstSymbol)
  map.addLayer({ id: 'route-line', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#0b0b3b', 'line-width': 6 } }, firstSymbol)

  map.addSource('landmarks', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: LANDMARKS.map((m) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: m.c }, properties: { ar: m.ar, en: m.en } })) },
  })
  map.addLayer({ id: 'landmark-dot', type: 'circle', source: 'landmarks', minzoom: 10, paint: { 'circle-radius': 5, 'circle-color': '#2b54e6', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } })
  if (!map.getStyle().glyphs) return
  map.addLayer({
    id: 'landmark-label',
    type: 'symbol',
    source: 'landmarks',
    minzoom: 10,
    layout: {
      'text-field': ['get', LANG === 'en' ? 'en' : 'ar'],
      'text-font': font,
      'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 15, 13],
      'text-offset': [0, 1.1],
      'text-anchor': 'top',
      'text-max-width': 9,
    },
    paint: { 'text-color': '#1f3db8', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 },
  })
}

// Without WebGL the vector map can't draw, so show real OpenStreetMap tiles
// (plain images) around the camera's centre: same streets and names, no
// animation.
function TileMap({ camera, padding }) {
  const box = useRef(null)
  const [size, setSize] = useState({ w: 390, h: 844 })
  useEffect(() => {
    const el = box.current?.parentElement
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  let center = camera.center
  let zoom = Math.round(camera.zoom ?? 15)
  if (camera.fit && camera.fit.length) {
    const [[w, so], [e, n]] = bounds(camera.fit)
    center = { lng: (w + e) / 2, lat: (so + n) / 2 }
    const span = Math.max(e - w, (n - so) * 1.3, 0.002)
    zoom = Math.max(10, Math.min(16, Math.floor(Math.log2((360 * (size.w / 256)) / span)) - 1))
  }
  center = center ?? { lng: 46.6846, lat: 24.6981 }
  zoom = Math.max(10, Math.min(17, zoom))
  const n = 2 ** zoom
  const px = ((center.lng + 180) / 360) * n * 256
  const latR = (center.lat * Math.PI) / 180
  const py = ((1 - Math.log(Math.tan(latR) + 1 / Math.cos(latR)) / Math.PI) / 2) * n * 256
  // keep the centre in the part of the screen the sheet leaves visible
  const top = padding?.top ?? 0
  const bottom = padding?.bottom ?? 0
  const cx = size.w / 2
  const cy = top + (size.h - top - bottom) / 2
  const x0 = Math.floor((px - cx) / 256)
  const y0 = Math.floor((py - cy) / 256)
  const x1 = Math.floor((px - cx + size.w) / 256)
  const y1 = Math.floor((py - cy + size.h) / 256)
  const tiles = []
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++)
      tiles.push(
        <img
          key={`${zoom}/${x}/${y}`}
          alt=""
          draggable={false}
          src={`https://tile.openstreetmap.org/${zoom}/${((x % n) + n) % n}/${y}.png`}
          style={{ position: 'absolute', width: 256, height: 256, left: Math.round(x * 256 - (px - cx)), top: Math.round(y * 256 - (py - cy)) }}
        />,
      )
  return (
    <div ref={box} className="tile-map">
      {tiles}
      <span className="tile-credit">© OpenStreetMap</span>
    </div>
  )
}
