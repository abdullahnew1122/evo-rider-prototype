// Sounds are generated with the Web Audio API (no audio files).
// Haptics use navigator.vibrate where the browser supports it (Android Chrome);
// iOS Safari has no vibrate API, so it stays silent there.

let ctx = null
let master = null
let muted = localStorage.getItem('evo-muted') === '1'
let hapticsOn = localStorage.getItem('evo-haptics') !== '0'
const listeners = new Set()

export const isMuted = () => muted
export const hapticsEnabled = () => hapticsOn
export function setMuted(v) {
  muted = v
  localStorage.setItem('evo-muted', v ? '1' : '0')
  listeners.forEach((f) => f())
}
export function setHaptics(v) {
  hapticsOn = v
  localStorage.setItem('evo-haptics', v ? '1' : '0')
  listeners.forEach((f) => f())
}
export function subscribe(f) {
  listeners.add(f)
  return () => listeners.delete(f)
}

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return null
    ctx = new C()
    master = ctx.createGain()
    master.gain.value = 0.55
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

// Unlock audio on the first touch (mobile browsers need a user gesture).
export function unlockAudio() {
  ac()
}

function tone({ freq = 880, to, dur = 0.12, type = 'sine', gain = 0.2, delay = 0, attack = 0.005 }) {
  const c = ac()
  if (!c || muted) return
  const t0 = c.currentTime + delay
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t0)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g)
  g.connect(master)
  o.start(t0)
  o.stop(t0 + dur + 0.05)
}

function vibrate(pattern) {
  if (!hapticsOn) return
  try {
    if (navigator.vibrate) navigator.vibrate(pattern)
  } catch (e) {
    /* not supported */
  }
}

export const fx = {
  // light tick for any button
  tap() {
    tone({ freq: 1800, to: 1200, dur: 0.035, type: 'triangle', gain: 0.05 })
    vibrate(6)
  },
  // choosing an option (ride type, reason, payment)
  select() {
    tone({ freq: 660, to: 990, dur: 0.07, type: 'sine', gain: 0.09 })
    vibrate(10)
  },
  // a sheet opens
  open() {
    tone({ freq: 420, to: 620, dur: 0.09, type: 'sine', gain: 0.05 })
  },
  close() {
    tone({ freq: 600, to: 400, dur: 0.08, type: 'sine', gain: 0.04 })
  },
  // map pin dropped after a drag
  drop() {
    tone({ freq: 300, to: 180, dur: 0.08, type: 'sine', gain: 0.12 })
    vibrate(12)
  },
  // request sent / something confirmed
  confirm() {
    tone({ freq: 523, dur: 0.1, gain: 0.1 })
    tone({ freq: 784, dur: 0.16, gain: 0.1, delay: 0.08 })
    vibrate(18)
  },
  // one sonar ping while searching for a captain
  ping() {
    tone({ freq: 1046, to: 1000, dur: 0.5, type: 'sine', gain: 0.05, attack: 0.01 })
    tone({ freq: 2093, dur: 0.25, type: 'sine', gain: 0.012, delay: 0.02 })
  },
  // captain accepted
  success() {
    tone({ freq: 523, dur: 0.14, gain: 0.12 })
    tone({ freq: 659, dur: 0.14, gain: 0.12, delay: 0.1 })
    tone({ freq: 784, dur: 0.14, gain: 0.12, delay: 0.2 })
    tone({ freq: 1046, dur: 0.32, gain: 0.12, delay: 0.3 })
    vibrate([20, 60, 20, 60, 40])
  },
  // push notification / captain arrived
  notify() {
    tone({ freq: 880, dur: 0.12, type: 'sine', gain: 0.12 })
    tone({ freq: 1320, dur: 0.22, type: 'sine', gain: 0.1, delay: 0.11 })
    vibrate([15, 80, 15])
  },
  message() {
    tone({ freq: 1200, to: 1600, dur: 0.06, type: 'sine', gain: 0.08 })
    vibrate(8)
  },
  // something went wrong
  error() {
    tone({ freq: 220, dur: 0.12, type: 'square', gain: 0.04 })
    tone({ freq: 180, dur: 0.18, type: 'square', gain: 0.04, delay: 0.12 })
    vibrate([40, 40, 40])
  },
  // cancel done
  cancel() {
    tone({ freq: 660, to: 330, dur: 0.22, type: 'sine', gain: 0.09 })
    vibrate(20)
  },
  // ringing tone for the masked call (one ring)
  ring() {
    tone({ freq: 440, dur: 0.4, type: 'sine', gain: 0.06 })
    tone({ freq: 480, dur: 0.4, type: 'sine', gain: 0.06 })
  },
  copy() {
    tone({ freq: 1400, dur: 0.05, gain: 0.06 })
    vibrate(8)
  },
}
