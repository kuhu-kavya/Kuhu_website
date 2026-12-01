import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

// ✏️ Tweak the sky here.
// Three layers of stars: far (many, dim, slow) to near (few, bright, fast).
// `per` = one star for every this many square pixels of screen (bigger = fewer stars).
// `speed` = how much the layer moves per pixel scrolled (the "depth" effect).
const LAYERS = [
  { per: 2600, speed: 0.03, size: [0.35, 0.8], alpha: [0.25, 0.55] },
  { per: 9000, speed: 0.09, size: [0.6, 1.2], alpha: [0.45, 0.8] },
  { per: 30000, speed: 0.2, size: [1.0, 1.7], alpha: [0.7, 1] },
]
const STAR_COLOURS = ['255, 244, 252', '255, 244, 252', '245, 189, 230', '214, 198, 255'] // white-pink, pink, lilac
const SHOOTING_EVERY = [3600, 8100] // a shooting star every 3.6–8.1 seconds
const SHOOTING_TIME = 800 // how long one takes to cross (ms)

const between = ([a, b]) => a + Math.random() * (b - a)

// The cosmic sky behind the homepage: still stars that drift at different
// depths as you scroll, soft nebula glows, and the odd pink shooting star.
export default function Galaxy() {
  const canvasRef = useRef(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let width = 0
    let height = 0
    let stars = []
    let shooting = [] // shooting stars currently flying
    let frame = 0
    let timer = 0

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      stars = LAYERS.flatMap((layer) =>
        Array.from({ length: Math.round((width * height) / layer.per) }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          r: between(layer.size),
          a: between(layer.alpha),
          c: STAR_COLOURS[Math.floor(Math.random() * STAR_COLOURS.length)],
          speed: reduceMotion ? 0 : layer.speed,
        })),
      )
      draw()
    }

    const draw = (now = performance.now()) => {
      ctx.clearRect(0, 0, width, height)
      const scroll = window.scrollY

      for (const s of stars) {
        // Shift by scroll and wrap round, so the sky never runs out.
        const y = (((s.y - scroll * s.speed) % height) + height) % height
        ctx.fillStyle = `rgba(${s.c}, ${s.a})`
        ctx.beginPath()
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }

      shooting = shooting.filter((m) => now - m.start < SHOOTING_TIME)
      for (const m of shooting) {
        const t = (now - m.start) / SHOOTING_TIME
        const fade = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25
        const headX = m.x + m.dx * m.travel * t
        const headY = m.y + m.dy * m.travel * t
        const tailX = headX - m.dx * m.length
        const tailY = headY - m.dy * m.length
        const gradient = ctx.createLinearGradient(headX, headY, tailX, tailY)
        gradient.addColorStop(0, `rgba(255, 240, 250, ${0.95 * fade})`)
        gradient.addColorStop(0.3, `rgba(245, 189, 230, ${0.6 * fade})`)
        gradient.addColorStop(1, 'rgba(245, 189, 230, 0)')
        ctx.strokeStyle = gradient
        ctx.lineWidth = 1.6
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(headX, headY)
        ctx.lineTo(tailX, tailY)
        ctx.stroke()
      }
    }

    // Redraw on the next frame (keeps scrolling smooth).
    const requestDraw = () => {
      if (!frame) frame = requestAnimationFrame((now) => {
        frame = 0
        draw(now)
        if (shooting.length) requestDraw() // keep animating while one is flying
      })
    }

    const launch = () => {
      if (!document.hidden) {
        const angle = ((between([20, 35]) * Math.PI) / 180) * (Math.random() < 0.5 ? 1 : -1)
        const goingLeft = angle < 0
        shooting.push({
          start: performance.now(),
          x: between([0.15, 0.85]) * width,
          y: between([0.05, 0.45]) * height,
          dx: (goingLeft ? -1 : 1) * Math.cos(Math.abs(angle)),
          dy: Math.sin(Math.abs(angle)),
          travel: between([220, 380]),
          length: between([90, 160]),
        })
        requestDraw()
      }
      timer = setTimeout(launch, between(SHOOTING_EVERY))
    }

    setup()
    window.addEventListener('resize', setup)
    window.addEventListener('scroll', requestDraw, { passive: true })
    if (!reduceMotion) timer = setTimeout(launch, between([1500, 3000]))

    return () => {
      window.removeEventListener('resize', setup)
      window.removeEventListener('scroll', requestDraw)
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [reduceMotion])

  return (
    <div className="galaxy" aria-hidden="true">
      <div className="galaxy__nebula" />
      <canvas ref={canvasRef} className="galaxy__stars" />
    </div>
  )
}
