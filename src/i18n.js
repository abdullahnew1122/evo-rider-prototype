// English mode for the prototype.
//
// The app is written in Arabic (Saudi copy). English mode translates what is
// on screen: every Arabic text node and label inside the app is swapped for
// its English line from en.js, and the layout flips to LTR. Arabic stays the
// default and is untouched, so the two versions always show the same screens.
import { EN, EN_PATTERNS } from './en.js'

const KEY = 'evo-lang'
const AR = /[\u0600-\u06FF]/
const ATTRS = ['aria-label', 'placeholder', 'title', 'alt']

export let LANG = (typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || 'ar'
const listeners = new Set()
export const onLang = (fn) => (listeners.add(fn), () => listeners.delete(fn))

const missing = new Set()
export function tr(s) {
  if (LANG !== 'en' || !s || !AR.test(s)) return s
  const lead = s.match(/^\s*/)[0]
  const tail = s.match(/\s*$/)[0]
  const core = s.trim()
  let out = EN[core]
  if (out == null) {
    for (const [re, fn] of EN_PATTERNS) {
      const m = core.match(re)
      if (m) {
        out = typeof fn === 'function' ? fn(...m) : fn
        if (out != null) break
      }
    }
  }
  if (out == null) {
    if (!missing.has(core)) {
      missing.add(core)
      if (typeof window !== 'undefined') (window.__evoMissing ??= []).push(core)
    }
    return s
  }
  return lead + out + tail
}

// Text nodes and attributes we changed, with the Arabic they had.
const origText = new WeakMap()
const origAttr = new WeakMap()

function doText(n) {
  const v = n.nodeValue
  if (!v || !AR.test(v)) return
  const t = tr(v)
  if (t !== v) {
    origText.set(n, v)
    n.nodeValue = t
  }
}
function doEl(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a)
    if (v && AR.test(v)) {
      const t = tr(v)
      if (t !== v) {
        const m = origAttr.get(el) ?? {}
        m[a] = v
        origAttr.set(el, m)
        el.setAttribute(a, t)
      }
    }
  }
}
function walk(root) {
  if (root.nodeType === 3) return doText(root)
  if (root.nodeType !== 1) return
  if (root.closest?.('[data-no-tr]')) return
  doEl(root)
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n.nodeType === 1 && n.hasAttribute('data-no-tr') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  })
  let n
  while ((n = w.nextNode())) n.nodeType === 3 ? doText(n) : doEl(n)
}
function revert(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let n = root
  do {
    if (n.nodeType === 3 && origText.has(n)) {
      n.nodeValue = origText.get(n)
      origText.delete(n)
    } else if (n.nodeType === 1 && origAttr.has(n)) {
      for (const [a, v] of Object.entries(origAttr.get(n))) n.setAttribute(a, v)
      origAttr.delete(n)
    }
  } while ((n = w.nextNode()))
}

let obs = null
function observe() {
  if (obs) return
  obs = new MutationObserver((ms) => {
    if (LANG !== 'en') return
    for (const m of ms) {
      if (m.type === 'characterData') doText(m.target)
      else if (m.type === 'attributes') doEl(m.target)
      else m.addedNodes.forEach(walk)
    }
  })
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS })
}

function applyDir() {
  const h = document.documentElement
  h.lang = LANG
  h.dir = LANG === 'en' ? 'ltr' : 'rtl'
  document.title = LANG === 'en' ? 'EVO · Rider app prototype' : 'إيفو · بروتوتايب تطبيق الراكب'
}

export function setLang(l) {
  if (l === LANG) return
  LANG = l
  try {
    localStorage.setItem(KEY, l)
  } catch (e) {
    /* private mode */
  }
  applyDir()
  if (l === 'en') walk(document.body)
  else revert(document.body)
  listeners.forEach((fn) => fn(l))
}

export function startI18n() {
  applyDir()
  observe()
  if (LANG === 'en') walk(document.body)
}
