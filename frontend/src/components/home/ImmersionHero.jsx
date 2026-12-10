import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  useAnimation,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { ArrowDown, ArrowRight, Plus, Sparkles } from 'lucide-react'
import { AnimatedCounter, Magnetic, Pressable, Reveal, StaggerGroup, StaggerItem, WordReveal } from '../motion/Reveal'
import { motionConfig } from '../../lib/motion-config'
import { motionTokens, springs } from '../../lib/motion-tokens'

export default function ImmersionHero({
  kicker,
  title,
  description,
  pinLabel,
  browseBoardLabel,
  myNoticesLabel,
  isMember,
  noticeCount,
  noticesLabel,
  scrollCueLabel,
  onBrowseBoard,
}) {
  const heroRef = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: springs.gentle.stiffness,
    damping: springs.gentle.damping,
    mass: 0.4,
  })

  const contentOpacity = useTransform(smoothProgress, [0, 0.72], [1, 0])
  const contentScale = useTransform(smoothProgress, [0, 1], [1, 0.92])
  const contentY = useTransform(smoothProgress, [0, 1], [0, 70])
  const watermarkX = useTransform(smoothProgress, [0, 1], [0, -260])

  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const smoothMouseX = useSpring(mouseX, {
    stiffness: springs.gentle.stiffness,
    damping: springs.gentle.damping,
  })
  const smoothMouseY = useSpring(mouseY, {
    stiffness: springs.gentle.stiffness,
    damping: springs.gentle.damping,
  })
  const glowX2 = useTransform(smoothMouseX, (value) => value * -0.7)
  const glowY2 = useTransform(smoothMouseY, (value) => value * -0.7)

  const cueControls = useAnimation()

  const animated = !reduce && motionConfig.shouldAnimate()

  useEffect(() => {
    if (!animated) return undefined
    let cancelled = false
    const play = () => {
      if (cancelled) return
      void cueControls.start({
        y: [0, 9, 0],
        opacity: [1, 0.55, 1],
        transition: {
          duration: motionTokens.duration.crawl * 1.8,
          repeat: Infinity,
          ease: 'easeInOut',
        },
      })
    }
    play()
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') cueControls.stop()
      else play()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      cueControls.stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [animated, cueControls])

  const handleMouseMove = (event) => {
    if (reduce) return
    const rect = event.currentTarget.getBoundingClientRect()
    mouseX.set(((event.clientX - rect.left) / rect.width - 0.5) * 44)
    mouseY.set(((event.clientY - rect.top) / rect.height - 0.5) * 30)
  }

  return (
    <section
      ref={heroRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        mouseX.set(0)
        mouseY.set(0)
      }}
      className="full-bleed relative -mt-7 flex min-h-svh items-center overflow-hidden text-chalk sm:-mt-9"
    >
      {!reduce && (
        <>
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-amber/20 blur-3xl"
            style={{ x: smoothMouseX, y: smoothMouseY }}
          />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 bottom-1/4 h-96 w-96 rounded-full bg-teal/20 blur-3xl"
            style={{ x: glowX2, y: glowY2 }}
          />
        </>
      )}

      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none whitespace-nowrap text-center text-[22vw] font-extrabold leading-none tracking-tight text-transparent"
        style={
          reduce
            ? { WebkitTextStroke: '1px rgba(237,242,240,0.14)' }
            : {
                x: watermarkX,
                WebkitTextStroke: '1px rgba(237,242,240,0.14)',
              }
        }
      >
        CAMPUS
      </motion.div>

      <motion.div
        className="relative z-10 mx-auto grid w-full max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:py-24"
        style={
          reduce
            ? undefined
            : { opacity: contentOpacity, scale: contentScale, y: contentY }
        }
      >
        <div className="flex flex-col items-start gap-6">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-chalk/25 bg-chalk/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-amber backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber" />
              </span>
              {kicker}
            </span>
          </Reveal>

          <h1 className="max-w-3xl text-4xl leading-[1.04] font-bold sm:text-5xl lg:text-6xl">
            <WordReveal text={title} />
          </h1>

          <Reveal delay={0.15}>
            <p className="max-w-xl text-base leading-relaxed text-chalk/75 sm:text-lg">
              {description}
            </p>
          </Reveal>

          <Reveal delay={0.25}>
            <div className="flex flex-wrap items-center gap-3">
              <Magnetic>
                <Pressable>
                  <Link to="/sell" className="btn btn-amber px-6 text-base shadow-[0_18px_40px_-16px_rgba(240,162,2,0.7)]">
                    <Plus className="h-5 w-5" aria-hidden="true" />
                    {pinLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Pressable>
              </Magnetic>
              <Magnetic>
                <Pressable>
                  <button
                    type="button"
                    onClick={onBrowseBoard}
                    className="btn border border-chalk/35 bg-chalk/5 px-6 text-base text-chalk backdrop-blur-md hover:bg-chalk/15"
                  >
                    {browseBoardLabel}
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                </Pressable>
              </Magnetic>
              {isMember && (
                <Magnetic>
                  <Pressable>
                    <Link
                      to="/my-listings"
                      className="btn border border-chalk/35 bg-chalk/5 px-6 text-base whitespace-nowrap text-chalk backdrop-blur-md hover:bg-chalk/15"
                    >
                      {myNoticesLabel}
                    </Link>
                  </Pressable>
                </Magnetic>
              )}
            </div>
          </Reveal>

          <StaggerGroup className="mt-2 flex flex-wrap gap-2.5">
            <StaggerItem>
              <span className="inline-flex items-center gap-2 rounded-full border border-chalk/20 bg-ink/40 px-3.5 py-2 text-xs font-semibold text-chalk/85 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                <AnimatedCounter to={noticeCount} /> {noticesLabel}
              </span>
            </StaggerItem>
            <StaggerItem>
              <span className="inline-flex items-center gap-2 rounded-full border border-chalk/20 bg-ink/40 px-3.5 py-2 text-xs font-semibold text-chalk/85 backdrop-blur-md">
                IUB · ISSTN Dschang
              </span>
            </StaggerItem>
          </StaggerGroup>
        </div>

        <div aria-hidden="true" className="hidden lg:block" />
      </motion.div>

      <button
        type="button"
        onClick={onBrowseBoard}
        className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] font-bold uppercase tracking-[0.3em] text-chalk/70 transition-colors hover:text-amber sm:flex"
        aria-label={scrollCueLabel}
      >
        {scrollCueLabel}
        <motion.span animate={animated ? cueControls : undefined} className="grid h-10 w-10 place-items-center rounded-full border border-chalk/30 bg-chalk/5 backdrop-blur-md">
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </motion.span>
      </button>
    </section>
  )
}
