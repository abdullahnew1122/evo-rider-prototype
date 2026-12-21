import { RIDE_TYPES, PROMOS, PAYMENTS, CAPTAIN_PREFS, PLACES } from './data.js'
import { tr } from './i18n.js'

export const typeOf = (id) => RIDE_TYPES.find((t) => t.id === id)
export const payOf = (id) => PAYMENTS.find((p) => p.id === id)
export const prefOf = (id) => CAPTAIN_PREFS.find((p) => p.id === id)
export const placeOf = (id) => PLACES.find((p) => p.id === id)

export function basePrice(s) {
  return (s.dest?.base ?? 29) + s.stops.length * 4 + s.priceBump + s.pickupDelta
}

export function rawPrice(s, typeId = s.rideType) {
  return Math.round(basePrice(s) * typeOf(typeId).factor)
}

export function discount(price, promo) {
  if (!promo) return 0
  const p = PROMOS[promo]
  if (!p) return 0
  return p.kind === 'percent' ? Math.round(price * p.value) / 100 : Math.min(price, p.value)
}

export function finalPrice(s, typeId = s.rideType) {
  const p = rawPrice(s, typeId)
  return Math.max(0, Math.round((p - discount(p, s.promo)) * 10) / 10)
}

export function tripMinutes(s) {
  if (s.routeInfo?.real && s.dest && !s.dest.resolving) return s.routeInfo.min
  return (s.dest?.min ?? 28) + s.stops.length * 5
}

export function tripKm(s) {
  if (s.routeInfo?.real) return Math.round(s.routeInfo.km * 10) / 10
  return s.dest?.km ?? 14.2
}

export function minutesAr(n) {
  if (n <= 1) return 'دقيقة'
  if (n === 2) return 'دقيقتين'
  if (n <= 10) return `${n} دقايق`
  return `${n} دقيقة`
}

export function normalize(t) {
  return t
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function searchPlaces(q) {
  const n = normalize(q)
  if (!n) return []
  return PLACES.filter((p) => !p.saved).filter((p) => normalize(p.name + ' ' + p.sub + ' ' + tr(p.name) + ' ' + tr(p.sub)).includes(n))
}
