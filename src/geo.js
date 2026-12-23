// Geography helpers and the free map services (OSRM routing, Nominatim addresses).
// Every network call has a timeout and an offline fallback, so the prototype
// keeps working if a service is slow or down.
import { OSRM, NOMINATIM, addressAt } from './data.js'
import { LANG } from './i18n.js'
import { BAKED } from './routes-baked.js'

const R = 6371000
const rad = (d) => (d * Math.PI) / 180
const deg = (r) => (r * 180) / Math.PI

export function distM(a, b) {
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function bearing(a, b) {
  const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat))
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng))
  return (deg(Math.atan2(y, x)) + 360) % 360
}

export function offsetM(p, dx, dy) {
  return { lng: p.lng + dx / (111320 * Math.cos(rad(p.lat))), lat: p.lat + dy / 110540 }
}

// A gentle curve, used when the routing service can't be reached.
export function curve(a, b, n = 40) {
  const mid = { lng: (a.lng + b.lng) / 2, lat: (a.lat + b.lat) / 2 }
  const dx = b.lng - a.lng
  const dy = b.lat - a.lat
  const c = { lng: mid.lng - dy * 0.18, lat: mid.lat + dx * 0.18 }
  const out = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const u = 1 - t
    out.push({ lng: u * u * a.lng + 2 * u * t * c.lng + t * t * b.lng, lat: u * u * a.lat + 2 * u * t * c.lat + t * t * b.lat })
  }
  return out
}

export function lineLength(coords) {
  let d = 0
  for (let i = 1; i < coords.length; i++) d += distM(coords[i - 1], coords[i])
  return d
}

// Point and heading at a fraction of a line's length.
export function along(coords, f) {
  if (!coords || coords.length === 0) return null
  if (coords.length === 1) return { pos: coords[0], bearing: 0, index: 0 }
  const total = lineLength(coords)
  let target = Math.max(0, Math.min(1, f)) * total
  for (let i = 1; i < coords.length; i++) {
    const seg = distM(coords[i - 1], coords[i])
    if (target <= seg || i === coords.length - 1) {
      const t = seg ? Math.min(1, target / seg) : 0
      const a = coords[i - 1]
      const b = coords[i]
      return { pos: { lng: a.lng + (b.lng - a.lng) * t, lat: a.lat + (b.lat - a.lat) * t }, bearing: bearing(a, b), index: i }
    }
    target -= seg
  }
  return { pos: coords[coords.length - 1], bearing: 0, index: coords.length - 1 }
}

// The rest of the line from a fraction onwards.
export function rest(coords, f) {
  const a = along(coords, f)
  if (!a) return []
  return [a.pos, ...coords.slice(a.index)]
}

export function bounds(points) {
  const lngs = points.map((p) => p.lng)
  const lats = points.map((p) => p.lat)
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ]
}

async function getJSON(url, ms = 7000) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), ms)
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } })
    if (!r.ok) throw new Error('http ' + r.status)
    return await r.json()
  } finally {
    clearTimeout(t)
  }
}

// ---------- routing (OSRM public demo server) ----------
const routeCache = new Map()
// A stored road route for the same two ends (within 250 m), when the live
// routing service can't be reached.
function baked(points) {
  if (points.length !== 2) return null
  const [a, b] = points
  for (const r of Object.values(BAKED)) {
    const s = { lng: r.coords[0][0], lat: r.coords[0][1] }
    const e = { lng: r.coords[r.coords.length - 1][0], lat: r.coords[r.coords.length - 1][1] }
    if (distM(a, s) < 250 && distM(b, e) < 250) {
      const coords = [a, ...r.coords.map(([lng, lat]) => ({ lng, lat })), b]
      return { coords, km: r.km, min: r.min, real: true }
    }
  }
  return null
}

export async function route(points) {
  const key = points.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(';')
  if (routeCache.has(key)) return routeCache.get(key)
  let result
  try {
    const j = await getJSON(`${OSRM}${key}?overview=full&geometries=geojson`)
    const r = j.routes?.[0]
    if (!r) throw new Error('no route')
    result = { coords: r.geometry.coordinates.map(([lng, lat]) => ({ lng, lat })), km: r.distance / 1000, min: Math.max(1, Math.round(r.duration / 60)), real: true }
  } catch (e) {
    result = baked(points)
  }
  if (!result) {
    let coords = []
    for (let i = 0; i < points.length - 1; i++) coords = coords.concat(curve(points[i], points[i + 1]).slice(i ? 1 : 0))
    const km = (lineLength(coords) / 1000) * 1.25
    result = { coords, km, min: Math.max(2, Math.round(km * 2.1)), real: false }
  }
  routeCache.set(key, result)
  return result
}

// ---------- addresses (Nominatim, at most 1 request a second) ----------
const geoCache = new Map()
let lastCall = 0
async function politely(fn) {
  const wait = Math.max(0, lastCall + 1100 - Date.now())
  lastCall = Date.now() + wait
  if (wait) await new Promise((r) => setTimeout(r, wait))
  return fn()
}

export async function reverse(p) {
  const key = `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`
  if (geoCache.has(key)) return geoCache.get(key)
  try {
    const j = await politely(() => getJSON(`${NOMINATIM}reverse?format=jsonv2&lat=${p.lat}&lon=${p.lng}&zoom=17&addressdetails=1&accept-language=${LANG}`))
    const a = j.address || {}
    const name = a.road || a.pedestrian || j.name || a.neighbourhood || a.suburb
    if (!name) throw new Error('no name')
    const sub = a.neighbourhood || a.suburb || a.city_district || a.quarter || a.city || 'الرياض'
    const out = { name, sub: sub === name ? a.city || 'الرياض' : sub }
    geoCache.set(key, out)
    return out
  } catch (e) {
    return addressAt(p)
  }
}

export async function searchOnline(q) {
  try {
    const url = `${NOMINATIM}search?format=jsonv2&q=${encodeURIComponent(q)}&accept-language=${LANG}&countrycodes=sa&viewbox=46.40,25.05,47.05,24.45&bounded=1&limit=6`
    const j = await politely(() => getJSON(url, 6000))
    return j.map((r) => {
      const parts = (r.display_name || '').split('،').map((x) => x.trim())
      return {
        id: 'osm-' + r.place_id,
        name: r.name || parts[0],
        short: r.name || parts[0],
        sub: parts.slice(1, 3).join('، ') || 'الرياض',
        pos: { lng: +r.lon, lat: +r.lat },
      }
    })
  } catch (e) {
    return null
  }
}
