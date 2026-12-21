// Small geometry helpers for routes drawn on the map image (world pixels).

export function curveBetween(a, b, bend = 0.18) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const px = -dy / len
  const py = dx / len
  const k = len * bend
  return {
    p0: a,
    c1: { x: a.x + dx * 0.35 + px * k, y: a.y + dy * 0.35 + py * k },
    c2: { x: a.x + dx * 0.65 - px * k, y: a.y + dy * 0.65 - py * k },
    p3: b,
  }
}

export function bez(c, t) {
  const u = 1 - t
  const x = u * u * u * c.p0.x + 3 * u * u * t * c.c1.x + 3 * u * t * t * c.c2.x + t * t * t * c.p3.x
  const y = u * u * u * c.p0.y + 3 * u * u * t * c.c1.y + 3 * u * t * t * c.c2.y + t * t * t * c.p3.y
  return { x, y }
}

export function bezAngle(c, t) {
  const a = bez(c, Math.max(0, t - 0.01))
  const b = bez(c, Math.min(1, t + 0.01))
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
}

// Part of the curve from t to 1 (de Casteljau split).
export function splitFrom(c, t) {
  const lerp = (p, q) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })
  const p01 = lerp(c.p0, c.c1)
  const p12 = lerp(c.c1, c.c2)
  const p23 = lerp(c.c2, c.p3)
  const p012 = lerp(p01, p12)
  const p123 = lerp(p12, p23)
  const p = lerp(p012, p123)
  return { p0: p, c1: p123, c2: p23, p3: c.p3 }
}

export const toD = (c) => `M${c.p0.x},${c.p0.y} C${c.c1.x},${c.c1.y} ${c.c2.x},${c.c2.y} ${c.p3.x},${c.p3.y}`

export function chainD(points) {
  let d = ''
  for (let i = 0; i < points.length - 1; i++) {
    const c = curveBetween(points[i], points[i + 1], i % 2 ? -0.08 : 0.12)
    d += i === 0 ? toD(c) : ` C${c.c1.x},${c.c1.y} ${c.c2.x},${c.c2.y} ${c.p3.x},${c.p3.y}`
  }
  return d
}

export function bbox(points) {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
  return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY }
}

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
