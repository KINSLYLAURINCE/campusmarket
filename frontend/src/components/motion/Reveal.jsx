import { useEffect, useState } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react'
import { motionConfig } from '../../lib/motion-config'
import { motionTokens, springs } from '../../lib/motion-tokens'
import { useSafeMotion } from '../../hooks/useSafeMotion'

function canObserveInView() {
  return typeof IntersectionObserver !== 'undefined'
}

export function Reveal({
  children,
  className,
  delay = 0,
  y = motionTokens.distance.lg,
  from = 'up',
  zoom = false,
}) {
  const reduce = useReducedMotion()
  const safe = useSafeMotion(y)

  if (reduce || !motionConfig.shouldAnimate() || !canObserveInView()) {
    return <div className={className}>{children}</div>
  }

  const initial =
    from === 'left'
      ? { opacity: 0, x: -y, scale: zoom ? 0.96 : 1 }
      : from === 'right'
        ? { opacity: 0, x: y, scale: zoom ? 0.96 : 1 }
        : { ...safe.initial, scale: zoom ? 0.96 : 1 }
  const animateTo =
    from === 'up'
      ? { ...safe.animate, scale: 1 }
      : { opacity: 1, x: 0, y: 0, scale: 1 }

  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={animateTo}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ ...springs.gentle, delay }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerGroup({
  children,
  className,
  delayChildren = 0.1,
  staggerChildren = 0.08,
}) {
  const reduce = useReducedMotion()

  if (reduce || !motionConfig.shouldAnimate() || !canObserveInView()) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren, delayChildren } },
      }}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className }) {
  const reduce = useReducedMotion()
  const safe = useSafeMotion(motionTokens.distance.md)

  if (reduce || !motionConfig.shouldAnimate() || !canObserveInView()) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      variants={{
        hidden: safe.initial,
        visible: { ...safe.animate, transition: springs.gentle },
      }}
    >
      {children}
    </motion.div>
  )
}

export function WordReveal({ text, className, delay = 0 }) {
  const reduce = useReducedMotion()

  if (reduce || !motionConfig.shouldAnimate() || !canObserveInView()) {
    return <span className={className}>{text}</span>
  }

  const words = text.split(' ')

  return (
    <motion.span
      className={className}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.06, delayChildren: delay },
        },
      }}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      aria-label={text}
    >
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          aria-hidden="true"
          className="inline-block overflow-hidden align-bottom pb-[0.12em] -mb-[0.12em]"
        >
          <motion.span
            className="inline-block will-change-transform"
            variants={{
              hidden: { y: '115%', rotate: 4 },
              visible: { y: '0%', rotate: 0, transition: springs.gentle },
            }}
          >
            {word}
          </motion.span>
          {index < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </motion.span>
  )
}

export function Pressable({ children, className }) {
  const reduce = useReducedMotion()

  if (reduce || !motionConfig.shouldAnimate() || !canObserveInView()) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      whileHover={{ scale: motionTokens.scale.pop }}
      whileTap={{ scale: motionTokens.scale.press }}
      transition={springs.snappy}
    >
      {children}
    </motion.div>
  )
}

export function Magnetic({ children, className, strength = 0.35 }) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const smoothX = useSpring(x, {
    stiffness: springs.gentle.stiffness,
    damping: springs.gentle.damping,
  })
  const smoothY = useSpring(y, {
    stiffness: springs.gentle.stiffness,
    damping: springs.gentle.damping,
  })

  if (reduce || !motionConfig.shouldAnimate() || !canObserveInView()) {
    return <div className={className}>{children}</div>
  }

  const handleMouseMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    x.set((event.clientX - rect.left - rect.width / 2) * strength)
    y.set((event.clientY - rect.top - rect.height / 2) * strength)
  }

  const handleMouseLeave = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div
      className={className}
      style={{ x: smoothX, y: smoothY }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {children}
    </motion.div>
  )
}

export function AnimatedCounter({ to, duration = motionTokens.duration.crawl }) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (reduce || !motionConfig.shouldAnimate()) return undefined

    const controls = animate(0, to, {
      duration,
      ease: motionTokens.easing.smooth,
      onUpdate: (value) => setDisplay(Math.round(value)),
    })

    return () => controls.stop()
  }, [to, duration, reduce])

  return <span className="tabular">{reduce ? to : display}</span>
}
