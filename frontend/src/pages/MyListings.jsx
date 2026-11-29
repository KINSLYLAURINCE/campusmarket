import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ClipboardList,
  Eye,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import ListingVisual from '../components/ListingVisual'
import Modal from '../components/Modal'
import StatePanel from '../components/StatePanel'
import { useAuth } from '../context/AuthContext'
import { deleteListing, listListings } from '../lib/api'
import { formatDate, formatMoney } from '../lib/format'
import { displayValue, t, useLocaleRefresh } from '../i18n/LocaleContext'

const statusKeys = {
  active: 'listings.status.active',
  sold: 'listings.status.sold',
  reserved: 'listings.status.reserved',
  removed: 'listings.status.removed',
}

const categoryKeys = {
  books: 'listings.category.books',
  electronics: 'listings.category.electronics',
  furniture: 'listings.category.furniture',
  clothing: 'listings.category.clothing',
  services: 'listings.category.services',
  other: 'listings.category.other',
}

const conditionKeys = {
  new: 'listings.condition.new',
  'like new': 'listings.condition.likeNew',
  like_new: 'listings.condition.likeNew',
  good: 'listings.condition.good',
  fair: 'listings.condition.fair',
}

const filters = [
  { key: 'all', label: 'listings.my.all' },
  { key: 'active', label: 'listings.status.active' },
  { key: 'sold', label: 'listings.status.sold' },
]

const emptyTitles = {
  active: 'listings.my.emptyActive',
  sold: 'listings.my.emptySold',
}

function statusLabel(status) {
  const key = statusKeys[status]
  return key ? t(key) : status || t('listings.status.active')
}

function categoryLabel(value) {
  const key = categoryKeys[String(value ?? '').toLowerCase()]
  return key ? t(key) : value
}

function conditionLabel(value) {
  const key = conditionKeys[String(value ?? '').toLowerCase()]
  return key ? t(key) : value
}

export default function MyListings() {
  useLocaleRefresh()
  const { notify } = useAuth()
  const [listings, setListings] = useState([])
  const [state, setState] = useState('loading')
  const [filter, setFilter] = useState('all')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const headingRef = useRef(null)
  const mountedRef = useRef(true)

  const fetchListings = useCallback(
    (isActive = () => true) =>
      listListings({ mine: 1 })
        .then((result) => {
          if (!isActive()) return
          setListings(result.data || [])
          setState('ready')
        })
        .catch(() => {
          if (isActive()) setState('error')
        }),
    [],
  )

  const reload = useCallback(() => {
    if (!mountedRef.current) return
    setState('loading')
    fetchListings(() => mountedRef.current)
  }, [fetchListings])

  useEffect(() => {
    let active = true
    mountedRef.current = true
    fetchListings(() => active)

    return () => {
      active = false
      mountedRef.current = false
    }
  }, [fetchListings])

  const counts = useMemo(
    () => ({
      all: listings.length,
      active: listings.filter((listing) => listing.status === 'active').length,
      sold: listings.filter((listing) => listing.status === 'sold').length,
    }),
    [listings],
  )

  const visibleListings = useMemo(
    () => (filter === 'all' ? listings : listings.filter((listing) => listing.status === filter)),
    [filter, listings],
  )

  async function confirmDelete() {
    if (!pendingDelete) return

    setDeleting(true)
    try {
      await deleteListing(pendingDelete.public_id)
      setListings((current) =>
        current.filter((listing) => listing.public_id !== pendingDelete.public_id),
      )
      setPendingDelete(null)
      notify(t('listings.detail.removed'))
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => headingRef.current?.focus())
      }
    } catch (error) {
      notify(error.message || t('listings.detail.removeError'), 'error')
    } finally {
      setDeleting(false)
    }
  }

  const closeDelete = useCallback(() => {
    if (!deleting) setPendingDelete(null)
  }, [deleting])

  if (state === 'loading') {
    return (
      <div className="mx-auto max-w-5xl">
        <StatePanel variant="loading" />
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className="mx-auto max-w-5xl">
        <StatePanel
          variant="error"
          title={t('listings.my.loadErrorTitle')}
          message={t('listings.my.loadErrorMessage')}
          onRetry={reload}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-ink/60 hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('listings.backToBoard')}
      </Link>

      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink/45">
            {t('listings.my.eyebrow')}
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mt-2 text-3xl font-black tracking-tight outline-none sm:text-4xl"
          >
            {t('listings.my.title')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink/65">{t('listings.my.intro')}</p>
        </div>
        <Link to="/sell" className="btn btn-primary min-h-[46px]">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t('listings.my.pinNew')}
        </Link>
      </section>

      <section className="slip grid grid-cols-3 gap-2 p-4 sm:gap-4 sm:p-5" aria-label={t('listings.my.summaryAria')}>
        <div>
          <p className="text-2xl font-black">{counts.all}</p>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink/55">{t('listings.my.total')}</p>
        </div>
        <div>
          <p className="text-2xl font-black text-blue">{counts.active}</p>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink/55">{t('listings.status.active')}</p>
        </div>
        <div>
          <p className="text-2xl font-black text-amber">{counts.sold}</p>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink/55">{t('listings.status.sold')}</p>
        </div>
      </section>

      <section className="flex flex-wrap gap-2" aria-label={t('listings.my.filterAria')} role="group">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            aria-pressed={filter === item.key}
            className={`btn min-h-[42px] ${
              filter === item.key ? 'btn-primary' : 'border border-ink/15 bg-chalk text-ink/70'
            }`}
          >
            {t(item.label)} <span className="font-mono tabular">({counts[item.key]})</span>
          </button>
        ))}
      </section>

      {visibleListings.length === 0 ? (
        <StatePanel
          title={
            counts.all === 0
              ? t('listings.my.emptyTitle')
              : t(emptyTitles[filter] || 'listings.my.emptyFiltered', { filter })
          }
          message={
            counts.all === 0
              ? t('listings.my.emptyMessage')
              : t('listings.my.emptyFilteredMessage')
          }
        />
      ) : (
        <section className="space-y-4" aria-label={t('listings.my.noticesAria')}>
          {visibleListings.map((listing) => {
            const title = displayValue(listing, 'title', 'title_key')
            const description = displayValue(listing, 'description', 'description_key')

            return (
            <article
              key={listing.id}
              className="slip flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
            >
              <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-paper sm:h-20 sm:w-28">
                <ListingVisual
                  art="bag"
                  imageUrl={listing.image_url}
                  title={title}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold">{title}</h2>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] ${
                      listing.status === 'sold'
                        ? 'bg-amber/15 text-amber'
                        : 'bg-blue/10 text-blue'
                    }`}
                  >
                    {statusLabel(listing.status)}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-ink/65">{description}</p>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/55">
                  <span className="font-bold text-ink">{formatMoney(listing.price_xaf)}</span>
                  <span>{categoryLabel(listing.category)}</span>
                  <span>{conditionLabel(listing.condition)}</span>
                  <span>
                    {t('listings.my.availability', {
                      count: listing.quantity ?? 1,
                      sold: listing.quantity_sold ?? 0,
                    })}
                  </span>
                  <span>{formatDate(listing.created_at)}</span>
                  {Number(listing.reports_count ?? listing.reports ?? 0) > 0 && (
                    <span className="font-bold text-alert">
                      {t('listings.my.reports', { count: Number(listing.reports_count ?? listing.reports ?? 0) })}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                <Link
                  to={`/listings/${listing.public_id}`}
                  className="btn min-h-[44px] border border-ink/15 bg-chalk text-ink/70"
                  aria-label={t('listings.my.viewAria', { title: title })}
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  {t('listings.view')}
                </Link>
                <Link
                  to={`/sell/${listing.public_id}`}
                  className="btn min-h-[44px] border border-ink/15 bg-chalk text-ink/70"
                  aria-label={t('listings.my.editAria', { title: title })}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  {t('listings.edit')}
                </Link>
                <button
                  type="button"
                  onClick={() => setPendingDelete(listing)}
                  className="btn min-h-[44px] border border-alert/30 bg-alert/5 text-alert hover:bg-alert/10"
                  aria-label={t('listings.my.removeAria', { title: title })}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {t('listings.remove')}
                </button>
              </div>
            </article>
            )
          })}
        </section>
      )}

      <p className="flex items-center gap-2 text-xs text-ink/50">
        <ClipboardList className="h-4 w-4" aria-hidden="true" />
        {t('listings.my.soldNote')}
      </p>

      <Modal
        open={Boolean(pendingDelete)}
        title={t('listings.removeTitle')}
        description={
          pendingDelete
            ? t('listings.my.removeDescription', {
                title: displayValue(pendingDelete, 'title', 'title_key'),
              })
            : undefined
        }
        onClose={closeDelete}
        footer={
          <>
            <button
              type="button"
              className="btn min-h-[44px] border border-ink/15 bg-chalk text-ink/70"
              onClick={() => setPendingDelete(null)}
              disabled={deleting}
            >
              {t('listings.keep')}
            </button>
            <button
              type="button"
              className="btn min-h-[44px] bg-alert text-chalk hover:brightness-95"
              onClick={confirmDelete}
              disabled={deleting}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {deleting ? t('listings.removing') : t('listings.removeNotice')}
            </button>
          </>
        }
      />
    </div>
  )
}
