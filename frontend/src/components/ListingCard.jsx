import { Link } from 'react-router-dom'
import { BadgeCheck, Flag } from 'lucide-react'
import ListingVisual from './ListingVisual'
import { formatMoney } from '../lib/format'
import { displayValue, t, useLocaleRefresh } from '../i18n/LocaleContext'

const conditionKeys = {
  new: 'listings.condition.new',
  'like new': 'listings.condition.likeNew',
  like_new: 'listings.condition.likeNew',
  good: 'listings.condition.good',
  fair: 'listings.condition.fair',
}

export default function ListingCard({ listing, index = 0 }) {
  useLocaleRefresh()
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
    <article
      className="slip slip-enter group flex flex-col overflow-hidden transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_18px_40px_-28px_rgba(20,32,31,0.7)]"
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
    >
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-2 z-10 h-3 w-3 -translate-x-1/2 rounded-full border border-ink/25 bg-ink shadow-[0_2px_3px_rgba(20,32,31,0.35)]"
      />

      <Link
        to={`/listings/${listing.public_id}`}
        className="block aspect-[4/3] overflow-hidden bg-paper"
        aria-label={t('shell.listing.viewListing', { title: title })}
      >
        <ListingVisual
          art={listing.art}
          imageUrl={listing.image_url}
          title={title}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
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
    </article>
  )
}
