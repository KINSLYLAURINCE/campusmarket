import { useEffect } from 'react'
import { useReducedMotion } from 'motion/react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { motionConfig } from '../../lib/motion-config'

const lenisRef = { current: null }

export function scrollToId(id) {
  window.dispatchEvent(new CustomEvent('cm:scroll-to', { detail: id }))
}

export default function SmoothScroll({ children }) {
  const reduce = useReducedMotion()

  useEffect(() => {
    const handleScrollTo = (event) => {
      const id = event.detail
      const target = typeof id === 'string' ? document.getElementById(id) : null
      if (!target) return

      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { offset: -84, duration: 1.4 })
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }

    window.addEventListener('cm:scroll-to', handleScrollTo)

    if (reduce || !motionConfig.shouldAnimate()) {
      return () => window.removeEventListener('cm:scroll-to', handleScrollTo)
    }

    const lenis = new Lenis({ duration: 1.15, smoothWheel: true })
    lenisRef.current = lenis
    let raf = 0
    const loop = (time) => {
      lenis.raf(time)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
      if (lenisRef.current === lenis) lenisRef.current = null
      window.removeEventListener('cm:scroll-to', handleScrollTo)
    }
  }, [reduce])

  return <>{children}</>
}
