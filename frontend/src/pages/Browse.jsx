import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, SlidersHorizontal } from 'lucide-react'
import ListingCard from '../components/ListingCard'
import StatePanel from '../components/StatePanel'
import { listListings } from '../lib/api'
import { mockCategories } from '../lib/mockData'
import { useAuth } from '../context/AuthContext'
import { t, useI18n } from '../i18n/LocaleContext'

export default function Browse() {
  const { locale } = useI18n()
  const { isMember } = useAuth()
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('recent')
  const [mine, setMine] = useState(false)
  const [listings, setListings] = useState([])
  const [state, setState] = useState('loading')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search), 220)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let active = true

    listListings({ search: query, category, sort, mine: mine ? '1' : undefined })
      .then((result) => {
        if (!active) return
        setListings(result.data || [])
        setState('ready')
      })
      .catch(() => active && setState('error'))

    return () => {
      active = false
    }
  }, [query, category, sort, mine, reload, locale])

  return (
    <div className="space-y-8">
      <section className="slip overflow-hidden bg-ink px-6 py-8 text-chalk sm:px-9 sm:py-10">
        <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-end">
          <div>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-amber">
              {t('browse.hero.kicker')}
            </p>
            <h1 className="max-w-2xl text-3xl font-bold leading-[1.1] sm:text-5xl">
              {t('browse.hero.title')}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-chalk/70 sm:text-base">
              {t('browse.hero.description')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            <Link to="/sell" className="btn btn-amber">
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('browse.pinListing')}
            </Link>
            {isMember && (
              <Link
                to="/my-listings"
                className="btn border border-chalk/25 text-chalk hover:bg-chalk/10"
              >
                {t('browse.myNotices')}
              </Link>
            )}
            <span className="hidden font-mono text-xs text-chalk/60 sm:block">
              {t('browse.hero.noticeCount', { count: listings.length })}
            </span>
          </div>
        </div>
      </section>

      <section aria-label={t('browse.filters.ariaLabel')} className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="listing-search" className="sr-only">
              {t('browse.filters.searchLabel')}
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/45"
              aria-hidden="true"
            />
            <input
              id="listing-search"
              type="search"
              className="field pl-11"
              placeholder={t('browse.filters.searchPlaceholder')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <label htmlFor="listing-sort" className="sr-only">
              {t('browse.filters.sortLabel')}
            </label>
            <span className="pointer-events-none absolute hidden" aria-hidden="true">
              <SlidersHorizontal />
            </span>
            <select
              id="listing-sort"
              className="field min-w-[10rem]"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="recent">{t('browse.filters.sortRecent')}</option>
              <option value="price-asc">{t('browse.filters.sortPriceAsc')}</option>
              <option value="price-desc">{t('browse.filters.sortPriceDesc')}</option>
            </select>
            {isMember && (
              <button
                type="button"
                className={`btn border border-ink/15 px-3 ${mine ? 'bg-amber' : 'bg-chalk'}`}
                aria-pressed={mine}
                onClick={() => setMine((value) => !value)}
              >
                {t('browse.myNotices')}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label={t('browse.filters.categoryAriaLabel')}>
          {['all', ...mockCategories()].map((item) => (
            <button
              key={item}
              type="button"
              className={`min-h-[38px] rounded-full border px-3 text-xs font-bold transition-colors duration-150 ${
                category === item
                  ? 'border-ink bg-ink text-chalk'
                  : 'border-ink/15 bg-paper text-ink/70 hover:border-amber'
              }`}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item === 'all' ? t('browse.category.all') : t(`browse.category.${item}`)}
            </button>
          ))}
        </div>
      </section>

      {state === 'loading' && <StatePanel variant="loading" />}
      {state === 'error' && (
        <StatePanel
          variant="error"
          title={t('browse.error.title')}
          message={t('browse.error.message')}
          onRetry={() => setReload((value) => value + 1)}
        />
      )}
      {state === 'ready' && listings.length === 0 && (
        <StatePanel
          title={mine ? t('browse.empty.mineTitle') : t('browse.empty.searchTitle')}
          message={
            mine
              ? t('browse.empty.mineMessage')
              : t('browse.empty.searchMessage')
          }
        />
      )}
      {state === 'ready' && listings.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing, index) => (
            <ListingCard key={listing.id} listing={listing} index={index} />
          ))}
        </div>
      )}
    </div>
  )
}
