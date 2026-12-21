import { PIN_SVG } from './Map.jsx'
import React, { createContext, useContext, useLayoutEffect, useRef } from 'react'
import { motion, useDragControls, AnimatePresence } from 'motion/react'
import { fx } from './feedback.js'

export const AppCtx = createContext(null)
export const useApp = () => useContext(AppCtx)

// Keeps the state a sheet was rendered with, so a sheet that is animating out
// still sees the data it was opened with.
export function Frozen({ s, children }) {
  const ctx = useContext(AppCtx)
  return <AppCtx.Provider value={{ ...ctx, s }}>{children}</AppCtx.Provider>
}

export const spring = { type: 'spring', stiffness: 420, damping: 38, mass: 0.9 }
export const sheetSpring = { type: 'spring', stiffness: 300, damping: 34 }

// Bottom sheet of a screen. Reports its height so the map can center its
// subject in the part of the screen that stays visible.
export function Sheet({ children, className = '', id, fold }) {
  const { setSheetH } = useApp()
  const ref = useRef(null)
  const controls = useDragControls()
  useLayoutEffect(() => {
    const el = ref.current
    const ro = new ResizeObserver(() => setSheetH(el.offsetHeight))
    ro.observe(el)
    setSheetH(el.offsetHeight)
    return () => ro.disconnect()
  }, [setSheetH])

  // fold = { collapsed, onCollapse, onExpand }: the sheet can be dragged down to a
  // compact state and dragged (or tapped) back up.
  const startDrag = (e) => {
    if (!fold) return
    if (e.target.closest('input, textarea')) return
    const sc = e.target.closest('.scroll')
    if (sc && sc.scrollTop > 0) return
    controls.start(e)
  }
  const dragProps = fold
    ? {
        drag: 'y',
        dragControls: controls,
        dragListener: false,
        dragConstraints: { top: 0, bottom: 0 },
        dragElastic: { top: 0.12, bottom: 0.55 },
        dragSnapToOrigin: true,
        dragTransition: { bounceStiffness: 420, bounceDamping: 32 },
        onPointerDown: startDrag,
        onDragEnd: (e, i) => {
          if (!fold.collapsed && (i.offset.y > 60 || i.velocity.y > 450)) fold.onCollapse()
          else if (fold.collapsed && (i.offset.y < -30 || i.velocity.y < -400)) fold.onExpand()
        },
      }
    : {}
  return (
    <motion.div
      key={id}
      ref={ref}
      className={`sheet ${fold ? 'foldable' : ''} ${fold?.collapsed ? 'collapsed' : ''} ${className}`}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%', transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
      transition={sheetSpring}
      {...dragProps}
    >
      <div
        className="grabber"
        role={fold ? 'button' : undefined}
        aria-label={fold ? (fold.collapsed ? 'كبّر' : 'صغّر') : undefined}
        onClick={fold ? () => (fold.collapsed ? fold.onExpand() : fold.onCollapse()) : undefined}
      />
      {children}
    </motion.div>
  )
}

// Folds a part of a sheet away (height to 0) when show is false.
export function Fold({ show, children }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          style={{ overflow: 'hidden' }}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 38, opacity: { duration: 0.18 } }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Content inside a sheet that cross-fades when its key changes.
export function Swap({ k, children, className = '' }) {
  return (
    <motion.div
      key={k}
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.12 } }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function Button({ kind = 'primary', size, loading, children, onClick, disabled, sound = 'tap', ...rest }) {
  return (
    <button
      className={`btn ${kind} ${size || ''}`}
      disabled={disabled || loading}
      onClick={(e) => {
        if (sound) fx[sound]?.()
        onClick?.(e)
      }}
      {...rest}
    >
      {loading ? <span className="spinner" /> : children}
    </button>
  )
}

export function IconButton({ children, onClick, variant = '', label, sound = 'tap', ...rest }) {
  return (
    <button
      className={`icon-btn ${variant}`}
      aria-label={label}
      onClick={(e) => {
        if (sound) fx[sound]?.()
        onClick?.(e)
      }}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Chip({ children, onClick, variant = '', sound = 'tap', className = '', ...rest }) {
  if (!onClick)
    return (
      <span className={`chip static ${variant} ${className}`} {...rest}>
        {children}
      </span>
    )
  return (
    <button
      className={`chip ${variant} ${className}`}
      onClick={(e) => {
        if (sound) fx[sound]?.()
        onClick(e)
      }}
      {...rest}
    >
      {children}
    </button>
  )
}

export function PlaceRow({ icon, title, sub, onClick, end, sound = 'tap', tone }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      className="place-row"
      onClick={
        onClick
          ? (e) => {
              if (sound) fx[sound]?.()
              onClick(e)
            }
          : undefined
      }
    >
      <span className={`ic ${tone ?? ''}`}>{icon}</span>
      <span className="txt stack">
        <span className="body-lg">{title}</span>
        {sub && <span className="body-md muted">{sub}</span>}
      </span>
      {end}
    </Tag>
  )
}

export function Radio() {
  return <span className="radio" />
}

export function Toggle({ on }) {
  return <span className={`toggle ${on ? 'on' : ''}`} />
}

export function Pressable({ className = '', onClick, children, sound = 'tap', ...rest }) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      className={className}
      onClick={(e) => {
        if (sound) fx[sound]?.()
        onClick?.(e)
      }}
      {...rest}
    >
      {children}
    </motion.button>
  )
}

// Pickup (person raising a hand) and destination (flag) glyphs, same as the map pins.
export function PinGlyph({ kind }) {
  return <span className="pin-glyph" dangerouslySetInnerHTML={{ __html: PIN_SVG[kind === 'pickup' ? 'pickup' : 'dest'] }} />
}
