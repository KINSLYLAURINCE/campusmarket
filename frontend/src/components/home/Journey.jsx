import { useEffect, useRef, useState } from 'react'
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import {
  ArrowRight,
  Bike,
  BookOpen,
  Cpu,
  LampDesk,
  Shirt,
  Wrench,
} from 'lucide-react'
import { motionConfig } from '../../lib/motion-config'
import { springs } from '../../lib/motion-tokens'

const PANELS = [
  { key: 'books', image: '/images/listings/books.webp', icon: BookOpen },
  { key: 'electronics', image: '/images/listings/speaker.jpg', icon: Cpu },
  { key: 'furniture', image: '/images/listings/lamp.jpg', icon: LampDesk },
  { key: 'clothing', image: '/images/listings/backpack.jpg', icon: Shirt },
  { key: 'services', image: '/images/listings/pencils.jpg', icon: Wrench },
  { key: 'other', image: '/images/listings/bicycle.jpg', icon: Bike },
]

export default function Journey({ kicker, title, description, labelFor, onSelectCategory, ctaHint }) {
  const sectionRef = useRef(null)
  const trackRef = useRef(null)
  const reduce = useReducedMotion()
  const [distance, setDistance] = useState(0)

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  })
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: springs.gentle.stiffness,
    damping: springs.gentle.damping,
    mass: 0.4,
  })

  useEffect(() => {
    const measure = () => {
      const track = trackRef.current
      if (!track) return
      setDistance(Math.max(0, track.scrollWidth - window.innerWidth))
    }
    measure()
    window.addEventListener('resize', measure)
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    if (trackRef.current && observer) observer.observe(trackRef.current)
    return () => {
      window.removeEventListener('resize', measure)
      observer?.disconnect()
    }
  }, [])

  const x = useTransform(smoothProgress, [0, 1], [0, -distance])
  const imageX = useTransform(smoothProgress, [0, 1], [-28, 28])
  const indexLabel = useTransform(smoothProgress, (value) => {
    const panel = Math.min(PANELS.length, Math.floor(value * PANELS.length) + 1)
    return `0${panel} / 0${PANELS.length}`
  })

  const animated = !reduce && motionConfig.shouldAnimate()

  if (!animated) {
    return (
      <section className="full-bleed px-4 py-14 text-chalk sm:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-amber">{kicker}</p>
          <h2 className="mt-2 text-3xl font-bold">{title}</h2>
          <p className="mt-2 max-w-xl text-chalk/70">{description}</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PANELS.map((panel) => {
              const Icon = panel.icon
              return (
                <button
                  key={panel.key}
                  type="button"
                  onClick={() => onSelectCategory(panel.key)}
                  className="group relative block h-52 overflow-hidden rounded-3xl text-left"
                >
                  <img src={panel.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <span className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />
                  <span className="absolute bottom-4 left-4 flex items-center gap-2 text-lg font-bold text-chalk">
                    <Icon className="h-5 w-5 text-amber" aria-hidden="true" />
                    {labelFor(panel.key)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section ref={sectionRef} className="full-bleed relative h-[380svh] text-chalk">
      <div className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden pb-8 pt-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-teal/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-amber/15 blur-3xl"
        />

        <div className="relative mx-auto mb-8 flex w-full max-w-7xl items-end justify-between gap-6 px-4 sm:px-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-amber">{kicker}</p>
            <h2 className="mt-2 max-w-xl text-3xl font-bold leading-tight sm:text-5xl">{title}</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-chalk/70 sm:text-base">{description}</p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-chalk/45">{ctaHint}</p>
          </div>
          <motion.span
            aria-hidden="true"
            className="hidden shrink-0 font-mono text-sm font-bold tracking-widest text-chalk/60 sm:block"
          >
            {indexLabel}
          </motion.span>
        </div>

        <motion.div
          ref={trackRef}
          style={{ x }}
          className="relative flex w-max gap-5 px-[6vw] will-change-transform sm:gap-6"
        >
          <div className="flex w-[68vw] shrink-0 flex-col justify-center pr-2 md:w-[34vw]">
            <span aria-hidden="true" className="text-[20vw] font-extrabold leading-none text-amber/15 md:text-[9rem]">
              01
            </span>
            <ArrowRight className="mt-4 h-11 w-11 text-amber" aria-hidden="true" />
            <p className="mt-4 max-w-md text-lg leading-relaxed text-chalk/70">{ctaHint}</p>
          </div>

          {PANELS.map((panel, index) => {
            const Icon = panel.icon
            return (
              <button
                key={panel.key}
                type="button"
                onClick={() => onSelectCategory(panel.key)}
                aria-label={labelFor(panel.key)}
                className="group relative block h-[46svh] w-[78vw] shrink-0 overflow-hidden rounded-[2rem] text-left shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] md:w-[36vw]"
              >
                <motion.div style={{ x: imageX }} className="absolute inset-0 -mx-8 scale-110">
                  <img
                    src={panel.image}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </motion.div>
                <span className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/25 to-transparent" />
                <span
                  aria-hidden="true"
                  className="absolute right-5 top-4 text-6xl font-extrabold text-chalk/25 md:text-7xl"
                >
                  0{index + 1}
                </span>
                <span className="absolute bottom-0 left-0 flex w-full items-end justify-between p-6 md:p-8">
                  <span>
                    <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-amber">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      CampusMarket
                    </span>
                    <span className="mt-2 block text-3xl font-extrabold md:text-5xl">
                      {labelFor(panel.key)}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-9 w-9 shrink-0 text-chalk transition-transform duration-500 group-hover:translate-x-3"
                    aria-hidden="true"
                  />
                </span>
              </button>
            )
          })}
          <div aria-hidden="true" className="w-[8vw] shrink-0" />
        </motion.div>

        <div className="relative mx-auto mt-10 w-full max-w-7xl px-4 sm:px-6">
          <div className="h-1 overflow-hidden rounded-full bg-chalk/15">
            <motion.div
              className="h-full origin-left bg-gradient-to-r from-amber to-teal"
              style={{ scaleX: smoothProgress }}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
