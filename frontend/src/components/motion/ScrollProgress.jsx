import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { springs } from '../../lib/motion-tokens'

export default function ScrollProgress() {
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: springs.snappy.stiffness,
    damping: springs.snappy.damping,
    mass: 0.4,
  })

  if (reduce) return null

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-1 origin-left bg-gradient-to-r from-amber via-amber to-teal"
      style={{ scaleX }}
    />
  )
}
