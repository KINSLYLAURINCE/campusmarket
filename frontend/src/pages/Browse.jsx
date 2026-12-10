import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Plus, Search, SlidersHorizontal } from 'lucide-react'
import ListingCard from '../components/ListingCard'
import StatePanel from '../components/StatePanel'
import ImmersionHero from '../components/home/ImmersionHero'
import Journey from '../components/home/Journey'
import SmoothScroll, { scrollToId } from '../components/motion/SmoothScroll'
import ScrollProgress from '../components/motion/ScrollProgress'
import { Magnetic, Pressable, Reveal, StaggerGroup, StaggerItem } from '../components/motion/Reveal'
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

  const handleSelectCategory = (nextCategory) => {
    setCategory(nextCategory)
    setMine(false)
    scrollToId('board')
  }

  return (
    <SmoothScroll>
      <ScrollProgress />
      <div className="overflow-x-clip">
        <div className="relative z-10">
            <ImmersionHero
              kicker={t('browse.hero.kicker')}
              title={t('browse.hero.title')}
              description={t('browse.hero.description')}
              pinLabel={t('browse.pinListing')}
              browseBoardLabel={t('browse.browseBoard')}
              myNoticesLabel={t('browse.myNotices')}
              isMember={isMember}
              noticeCount={listings.length}
              noticesLabel={t('browse.immersive.noticesLabel')}
              scrollCueLabel={t('browse.immersive.scrollCue')}
              onBrowseBoard={() => scrollToId('board')}
            />

            <Journey
              kicker={t('browse.journey.kicker')}
              title={t('browse.journey.title')}
              description={t('browse.journey.description')}
              ctaHint={t('browse.journey.ctaHint')}
              labelFor={(key) => t(`browse.category.${key}`)}
              onSelectCategory={handleSelectCategory}
            />
        </div>

        <div className="relative z-10 px-4 pb-12 pt-16 sm:px-6">
        <section
          id="board"
          aria-label={t('browse.filters.ariaLabel')}
          className="scroll-mt-24 space-y-4"
        >
          <Reveal>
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
              <div className="relative flex gap-2">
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
                    className={`btn shrink-0 border border-ink/15 px-3 whitespace-nowrap ${mine ? 'bg-amber' : 'bg-chalk'}`}
                    aria-pressed={mine}
                    onClick={() => setMine((value) => !value)}
                  >
                    {t('browse.myNotices')}
                  </button>
                )}
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t('browse.filters.categoryAriaLabel')}>
              {['all', ...mockCategories()].map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`min-h-[38px] rounded-full border px-3 text-xs font-bold backdrop-blur-md transition-all duration-150 hover:-translate-y-0.5 ${
                    category === item
                      ? 'border-amber bg-amber text-ink shadow-[0_10px_28px_-10px_rgba(240,162,2,0.8)]'
                      : 'border-chalk/30 bg-chalk/5 text-chalk/80 hover:border-amber hover:text-chalk'
                  }`}
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                >
                  {item === 'all' ? t('browse.category.all') : t(`browse.category.${item}`)}
                </button>
              ))}
            </div>
          </Reveal>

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
            <StaggerGroup
              key={`${category}-${query}-${sort}-${mine ? 'mine' : 'all'}`}
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {listings.map((listing, index) => (
                <StaggerItem key={listing.id} className="h-full">
                  <ListingCard listing={listing} index={index} />
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </section>

        <Reveal zoom className="mt-16">
          <section className="relative overflow-hidden rounded-[14px] border border-chalk/20 bg-chalk/10 px-6 py-12 text-chalk shadow-[0_24px_60px_-30px_rgba(0,0,0,0.6)] backdrop-blur-md sm:px-10 sm:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-amber/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-teal/20 blur-3xl"
            />
            <div className="relative flex flex-col items-start gap-5">
              <h2 className="max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">
                {t('browse.finale.title')}
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-chalk/70 sm:text-base">
                {t('browse.finale.description')}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Magnetic>
                  <Pressable>
                    <Link to="/sell" className="btn btn-amber px-6">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      {t('browse.pinListing')}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Pressable>
                </Magnetic>
                <button
                  type="button"
                  onClick={() => scrollToId('board')}
                  className="btn border border-chalk/25 text-chalk hover:bg-chalk/10"
                >
                  {t('browse.browseBoard')}
                </button>
              </div>
            </div>
          </section>
        </Reveal>
        </div>
      </div>
    </SmoothScroll>
  )
}
