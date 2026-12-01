import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import Sparkle from './Sparkle.jsx'

// How far the star turns per pixel scrolled (0.25 = a full turn every 1440px).
const TURN_PER_PIXEL = 0.25
// Sparkle trail: drop a tiny star every this many pixels the mouse moves…
const TRAIL_SPACING = 26
// …and let each one fade away over this many milliseconds.
const TRAIL_LIFE = 700

// Only for a mouse or trackpad: phones and tablets have no cursor.
const hasMouse = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

// A pink four-point star that replaces the mouse pointer, spins as you scroll,
// and leaves a short trail of tiny fading stars as it moves.
export default function StarCursor() {
  const [enabled] = useState(hasMouse)
  const [visible, setVisible] = useState(false)
  const [overLink, setOverLink] = useState(false)
  const [trail, setTrail] = useState([])
  const reduceMotion = useReducedMotion()
  const lastDrop = useRef(null)
  const nextId = useRef(0)

  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const { scrollY } = useScroll()
  const rotate = useTransform(scrollY, (s) => (reduceMotion ? 0 : s * TURN_PER_PIXEL))

  useEffect(() => {
    if (!enabled) return
    document.documentElement.classList.add('has-star-cursor')
    const timers = new Set()

    const move = (e) => {
      x.set(e.clientX)
      y.set(e.clientY)
      setVisible(true)
      // A little bigger over anything clickable.
      setOverLink(Boolean(e.target.closest?.('a, button, input, label, [role="button"]')))

      // Drop a trail star once the mouse has moved far enough.
      if (reduceMotion) return
      const last = lastDrop.current
      if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < TRAIL_SPACING) return
      lastDrop.current = { x: e.clientX, y: e.clientY }
      const spark = {
        id: nextId.current++,
        x: e.clientX + (Math.random() - 0.5) * 10,
        y: e.clientY + (Math.random() - 0.5) * 10,
        size: 7 + Math.random() * 7,
        turn: (Math.random() - 0.5) * 90,
      }
      setTrail((t) => [...t.slice(-14), spark])
      const timer = setTimeout(() => {
        setTrail((t) => t.filter((s) => s.id !== spark.id))
        timers.delete(timer)
      }, TRAIL_LIFE)
      timers.add(timer)
    }
    const hide = () => {
      setVisible(false)
      lastDrop.current = null
    }

    window.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', hide)
    return () => {
      document.documentElement.classList.remove('has-star-cursor')
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', hide)
      timers.forEach(clearTimeout)
    }
  }, [enabled, reduceMotion, x, y])

  if (!enabled) return null

  return (
    <>
      {trail.map((s) => (
        <motion.div
          key={s.id}
          className="star-trail"
          aria-hidden="true"
          style={{ left: s.x, top: s.y, width: s.size, height: s.size, marginLeft: -s.size / 2, marginTop: -s.size / 2 }}
          initial={{ opacity: 0.9, scale: 1, rotate: 0, y: 0 }}
          animate={{ opacity: 0, scale: 0.2, rotate: s.turn, y: 14 }}
          transition={{ duration: TRAIL_LIFE / 1000, ease: 'easeOut' }}
        >
          <Sparkle />
        </motion.div>
      ))}

      <motion.div
        className="star-cursor"
        aria-hidden="true"
        style={{ x, y, rotate, opacity: visible ? 1 : 0, scale: overLink ? 1.5 : 1 }}
      >
        <Sparkle />
      </motion.div>
    </>
  )
}
