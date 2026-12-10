import { Link } from 'react-router-dom'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react'
import { BadgeCheck, Flag } from 'lucide-react'
import ListingVisual from './ListingVisual'
import { formatMoney } from '../lib/format'
import { displayValue, t, useLocaleRefresh } from '../i18n/LocaleContext'
import { motionConfig } from '../lib/motion-config'
import { springs } from '../lib/motion-tokens'

const conditionKeys = {
  new: 'listings.condition.new',
  'like new': 'listings.condition.likeNew',
  like_new: 'listings.condition.likeNew',
  good: 'listings.condition.good',
  fair: 'listings.condition.fair',
}

export default function ListingCard({ listing, index = 0 }) {
  useLocaleRefresh()
  const reduce = useReducedMotion()
  const tiltEnabled = !reduce && motionConfig.shouldAnimate()

  const rotateX = useMotionValue(0)
  const rotateY = useMotionValue(0)
  const smoothRotateX = useSpring(rotateX, {
    stiffness: springs.gentle.stiffness,
    damping: springs.gentle.damping,
  })
  const smoothRotateY = useSpring(rotateY, {
    stiffness: springs.gentle.stiffness,
    damping: springs.gentle.damping,
  })
  const glareX = useMotionValue(50)
  const glareY = useMotionValue(50)
  const glare = useMotionTemplate`radial-gradient(420px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.22), transparent 65%)`

  const handlePointerMove = (event) => {
    if (!tiltEnabled) return
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      !window.matchMedia('(pointer: fine)').matches
    ) return
    const rect = event.currentTarget.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    rotateY.set((px - 0.5) * 14)
    rotateX.set((0.5 - py) * 11)
    glareX.set(px * 100)
    glareY.set(py * 100)
  }

  const handlePointerLeave = () => {
    rotateX.set(0)
    rotateY.set(0)
    glareX.set(50)
    glareY.set(50)
  }

  const reportCount = Number(listing.reports_count ?? listing.reports ?? 0)
  const title = displayValue(listing, 'title', 'title_key')
  const description = displayValue(listing, 'description', 'description_key')
  const sellerName = displayValue(listing, 'seller_name', 'seller_name_key')
  const category = t(`listings.category.${String(listing.category ?? '').toLowerCase()}`, {
    fallback: listing.category,
  })
  const conditionKey = conditionKeys[String(listing.condition ?? '').toLowerCase()]
  const condition = conditionKey ? t(conditionKey) : listing.condition

  return (
    <motion.article
      data-index={index}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="slip group relative flex h-full flex-col overflow-hidden will-change-transform"
      style={
        tiltEnabled
          ? {
              rotateX: smoothRotateX,
              rotateY: smoothRotateY,
              transformPerspective: 900,
            }
          : undefined
      }
    >
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-2 z-30 h-3 w-3 -translate-x-1/2 rounded-full border border-ink/25 bg-ink shadow-[0_2px_3px_rgba(20,32,31,0.35)]"
      />

      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={tiltEnabled ? { background: glare } : undefined}
      />

      <Link
        to={`/listings/${listing.public_id}`}
        className="relative z-10 block aspect-[4/3] shrink-0 overflow-hidden bg-paper"
        aria-label={t('shell.listing.viewListing', { title: title })}
      >
        <ListingVisual
          art={listing.art}
          imageUrl={listing.image_url}
          title={title}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.06]"
        />
      </Link>

      <div className="relative z-10 flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <span className="price-tag">{formatMoney(listing.price_xaf)}</span>
          <span className="mt-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/55">
            {condition}
          </span>
        </div>

        <div>
          <h3 className="text-[1.05rem] font-bold leading-snug text-ink">
            <Link to={`/listings/${listing.public_id}`} className="hover:underline">
              {title}
            </Link>
          </h3>
          <p className="mt-1 line-clamp-2 text-sm text-ink/65">{description}</p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-ink/10 pt-3 text-xs text-ink/60">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate">{sellerName}</span>
            {listing.verified && (
              <BadgeCheck className="h-4 w-4 shrink-0 text-blue" aria-label={t('shell.listing.verifiedSeller')} />
            )}
          </span>
          <span className="flex items-center gap-1 font-mono tabular">
            {category}
            {reportCount > 0 && (
              <span
                className="ml-1 flex items-center gap-0.5 text-alert"
                title={t('shell.listing.reports', { count: reportCount })}
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                {reportCount}
              </span>
            )}
          </span>
        </div>
      </div>
    </motion.article>
  )
}
