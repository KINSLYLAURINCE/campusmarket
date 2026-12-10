import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import * as THREE from 'three'
import { motionConfig } from '../../lib/motion-config'

const COLORS = {
  amber: 0xf0a202,
  teal: 0x2a9d8f,
  blue: 0x3a6fd8,
  chalk: 0xedf2f0,
  ink: 0x14201f,
}

const SHARD_COLORS = [COLORS.amber, COLORS.teal, COLORS.blue, COLORS.chalk]

function seededRandom(seed) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}

export default function HeroScene({ className, progressRef }) {
  const canvasRef = useRef(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !canvas.parentElement) return undefined

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      canvas.style.display = 'none'
      return undefined
    }

    const animated = !reduce && motionConfig.shouldAnimate()
    const random = seededRandom(20261210)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setClearColor(0x000000, 0)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x101b1a, 0.03)

    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120)
    camera.position.set(0, 0, 11)

    scene.add(new THREE.AmbientLight(0xbcccdc, 0.85))
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4)
    keyLight.position.set(-4, 6, 6)
    scene.add(keyLight)
    const amberLight = new THREE.PointLight(COLORS.amber, 140, 40, 2)
    amberLight.position.set(5, 3, 5)
    scene.add(amberLight)
    const tealLight = new THREE.PointLight(COLORS.teal, 90, 40, 2)
    tealLight.position.set(-6, -3, 4)
    scene.add(tealLight)

    const world = new THREE.Group()
    scene.add(world)

    const core = new THREE.Group()
    world.add(core)

    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.18, 0.34, 220, 28),
      new THREE.MeshStandardMaterial({
        color: COLORS.amber,
        metalness: 0.85,
        roughness: 0.26,
      }),
    )
    core.add(knot)

    const knotWire = new THREE.Mesh(
      knot.geometry,
      new THREE.MeshBasicMaterial({
        color: COLORS.chalk,
        wireframe: true,
        transparent: true,
        opacity: 0.1,
      }),
    )
    knotWire.scale.setScalar(1.015)
    core.add(knotWire)

    const innerCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.58, 0),
      new THREE.MeshStandardMaterial({
        color: COLORS.teal,
        emissive: COLORS.teal,
        emissiveIntensity: 0.55,
        metalness: 0.4,
        roughness: 0.35,
        flatShading: true,
      }),
    )
    core.add(innerCore)

    const rings = []
    const ringDefs = [
      { radius: 2.05, color: COLORS.amber, opacity: 0.85, tiltX: 1.15, tiltZ: 0.25, speed: 0.35 },
      { radius: 2.5, color: COLORS.chalk, opacity: 0.35, tiltX: 1.45, tiltZ: -0.4, speed: -0.22 },
      { radius: 2.95, color: COLORS.teal, opacity: 0.6, tiltX: 0.85, tiltZ: 0.7, speed: 0.16 },
    ]
    ringDefs.forEach((def, index) => {
      const ringGroup = new THREE.Group()
      ringGroup.rotation.set(def.tiltX, 0, def.tiltZ)
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(def.radius, 0.016, 10, 180),
        new THREE.MeshBasicMaterial({
          color: def.color,
          transparent: true,
          opacity: def.opacity,
        }),
      )
      ringGroup.add(ring)
      core.add(ringGroup)

      const orbiters = []
      const orbCount = index === 0 ? 5 : 3
      for (let i = 0; i < orbCount; i += 1) {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(index === 0 ? 0.09 : 0.065, 16, 16),
          new THREE.MeshStandardMaterial({
            color: def.color,
            emissive: def.color,
            emissiveIntensity: 0.9,
            metalness: 0.3,
            roughness: 0.3,
          }),
        )
        ringGroup.add(orb)
        orbiters.push({
          mesh: orb,
          angle: (i / orbCount) * Math.PI * 2 + index,
          speed: def.speed * (1.4 + i * 0.12),
          radius: def.radius,
        })
      }
      rings.push({ group: ringGroup, def, orbiters })
    })

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(2.05, 32, 32),
      new THREE.MeshBasicMaterial({
        color: COLORS.amber,
        transparent: true,
        opacity: 0.05,
        depthWrite: false,
      }),
    )
    core.add(halo)

    const shardGroup = new THREE.Group()
    world.add(shardGroup)
    const shards = []
    const shardGeometry = new THREE.BoxGeometry(0.16, 0.16, 0.16)
    for (let i = 0; i < 46; i += 1) {
      const color = SHARD_COLORS[i % SHARD_COLORS.length]
      const shard = new THREE.Mesh(
        shardGeometry,
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.35,
          metalness: 0.6,
          roughness: 0.35,
        }),
      )
      shard.position.set(
        -10 + random() * 20,
        -4.5 + random() * 9,
        -13 + random() * 11,
      )
      shard.rotation.set(random() * Math.PI, random() * Math.PI, 0)
      const scale = 0.6 + random() * 1.5
      shard.scale.setScalar(scale)
      shardGroup.add(shard)
      shards.push({
        mesh: shard,
        rotateSpeed: 0.3 + random() * 0.9,
        baseY: shard.position.y,
        phase: random() * Math.PI * 2,
      })
    }

    const particleCount = 2600
    const positions = new Float32Array(particleCount * 3)
    const particleColors = new Float32Array(particleCount * 3)
    const color = new THREE.Color()
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = -16 + random() * 32
      positions[i * 3 + 1] = -9 + random() * 18
      positions[i * 3 + 2] = -26 + random() * 30
      color.setHex(SHARD_COLORS[Math.floor(random() * SHARD_COLORS.length)])
      particleColors[i * 3] = color.r
      particleColors[i * 3 + 1] = color.g
      particleColors[i * 3 + 2] = color.b
    }
    const particleGeometry = new THREE.BufferGeometry()
    particleGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3),
    )
    particleGeometry.setAttribute(
      'color',
      new THREE.BufferAttribute(particleColors, 3),
    )
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({
        size: 0.055,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    )
    world.add(particles)

    const grid = new THREE.GridHelper(44, 44, COLORS.teal, COLORS.blue)
    grid.position.y = -3.1
    if (grid.material) {
      grid.material.transparent = true
      grid.material.opacity = 0.16
    }
    world.add(grid)

    const mouse = { x: 0, y: 0 }
    const smoothed = { x: 0, y: 0 }

    let width = 1
    let height = 1
    const coreBase = { x: 0, y: 0 }
    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      width = Math.max(1, parent.clientWidth)
      height = Math.max(1, parent.clientHeight)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      const isWide = camera.aspect > 1.05
      core.position.set(isWide ? 3.1 : 0, isWide ? 0.15 : 1.45, 0)
      coreBase.x = core.position.x
      coreBase.y = core.position.y
      core.scale.setScalar(isWide ? 1 : 0.72)
      world.position.y = isWide ? 0 : 0.4
    }
    resize()

    const renderFrame = (time) => {
      const elapsed = time * 0.001
      const rawScroll = progressRef?.get ? progressRef.get() : 0
      const scroll = Math.min(1, Math.max(0, rawScroll))
      if (scroll > 0.985) return

      smoothed.x += (mouse.x - smoothed.x) * 0.045
      smoothed.y += (mouse.y - smoothed.y) * 0.045

      core.position.x = coreBase.x - scroll * 1.6
      core.position.y = coreBase.y + scroll * 0.7

      knot.rotation.y = elapsed * 0.22 + scroll * 3.4
      knot.rotation.x = Math.sin(elapsed * 0.3) * 0.28 + scroll * 1.5
      knotWire.rotation.copy(knot.rotation)
      const breathing = 1 + Math.sin(elapsed * 0.85) * 0.035
      knot.scale.setScalar(breathing)
      innerCore.rotation.y = -elapsed * 0.55 + scroll * 3.8
      innerCore.rotation.x = elapsed * 0.4
      halo.scale.setScalar(1 + Math.sin(elapsed * 0.7) * 0.06)

      rings.forEach(({ group, def, orbiters }, index) => {
        group.rotation.y = elapsed * def.speed * 0.35 + index * 0.4
        orbiters.forEach((orbiter) => {
          orbiter.angle += 0.0055 * orbiter.speed * 3.2
          orbiter.mesh.position.set(
            Math.cos(orbiter.angle) * orbiter.radius,
            Math.sin(orbiter.angle) * orbiter.radius,
            0,
          )
        })
      })

      shards.forEach((shard) => {
        shard.mesh.rotation.x += 0.003 * shard.rotateSpeed
        shard.mesh.rotation.y += 0.004 * shard.rotateSpeed
        shard.mesh.position.y =
          shard.baseY + Math.sin(elapsed * 0.6 + shard.phase) * 0.22
      })

      particles.rotation.y = elapsed * 0.018 + smoothed.x * 0.12 + scroll * 0.5
      particles.rotation.z = smoothed.y * 0.03

      camera.position.x += (smoothed.x * 1.1 - camera.position.x) * 0.04
      camera.position.y += (-smoothed.y * 0.7 - camera.position.y) * 0.04
      camera.position.z += (11 - scroll * 7.0 - camera.position.z) * 0.06
      camera.lookAt(
        core.position.x * 0.55 + smoothed.x * 0.4,
        smoothed.y * 0.25,
        0,
      )
      world.rotation.y = smoothed.x * 0.1 + scroll * 0.75

      renderer.render(scene, camera)
    }

    let raf = 0
    let inView = true
    const loop = (time) => {
      raf = requestAnimationFrame(loop)
      if (!inView || document.visibilityState === 'hidden') return
      renderFrame(time)
    }

    const onMouseMove = (event) => {
      mouse.x = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1
      mouse.y = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1
    }

    const observer = new ResizeObserver(() => {
      resize()
      if (!animated) renderFrame(performance.now())
    })
    observer.observe(canvas.parentElement)

    const intersection =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            inView = entries[0]?.isIntersecting ?? true
          }, { threshold: 0 })
        : null
    intersection?.observe(canvas)

    if (animated) {
      window.addEventListener('mousemove', onMouseMove, { passive: true })
      raf = requestAnimationFrame(loop)
    } else {
      renderFrame(performance.now())
    }

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      intersection?.disconnect()
      window.removeEventListener('mousemove', onMouseMove)
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose()
        const materials = Array.isArray(object.material)
          ? object.material
          : object.material
            ? [object.material]
            : []
        materials.forEach((material) => material.dispose())
      })
      renderer.dispose()
    }
  }, [reduce, progressRef])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  )
}
