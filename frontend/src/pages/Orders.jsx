import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ReceiptText } from 'lucide-react'
import StatePanel from '../components/StatePanel'
import { listOrders } from '../lib/api'
import { formatDate, formatMoney } from '../lib/format'
import { displayValue, t, useLocaleRefresh } from '../i18n/LocaleContext'

const statuses = {
  pending: { label: 'listings.orders.status.pending', className: 'bg-amber/20 text-ink' },
  paid: { label: 'listings.orders.status.paid', className: 'bg-blue/10 text-blue' },
  cancelled: { label: 'listings.orders.status.cancelled', className: 'bg-ink/5 text-ink/50' },
}

export default function Orders() {
  useLocaleRefresh()
  const [orders, setOrders] = useState([])
  const [state, setState] = useState('loading')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    listOrders()
      .then((result) => {
        if (!active) return
        setOrders(result.data || [])
        setState('ready')
      })
      .catch(() => active && setState('error'))
    return () => {
      active = false
    }
  }, [reload])

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber">{t('listings.orders.eyebrow')}</p>
          <h1 className="mt-2 text-3xl font-bold">{t('listings.orders.title')}</h1>
          <p className="mt-2 text-sm text-ink/65">{t('listings.orders.intro')}</p>
        </div>
        <Link to="/" className="btn border border-ink/15">
          {t('listings.orders.findMore')}
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {state === 'loading' && <StatePanel variant="loading" />}
      {state === 'error' && (
        <StatePanel
          variant="error"
          title={t('listings.orders.loadErrorTitle')}
          message={t('listings.orders.loadErrorMessage')}
          onRetry={() => {
            setState('loading')
            setReload((value) => value + 1)
          }}
        />
      )}
      {state === 'ready' && orders.length === 0 && (
        <StatePanel
          title={t('listings.orders.emptyTitle')}
          message={t('listings.orders.emptyMessage')}
        />
      )}

      {state === 'ready' && orders.length > 0 && (
        <section className="space-y-3" aria-label={t('listings.orders.historyAria')}>
          {orders.map((order) => {
            const status = statuses[order.status] || statuses.pending
            return (
              <article key={order.id} className="slip flex flex-wrap items-center gap-4 p-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue/10">
                  <ReceiptText className="h-5 w-5 text-blue" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-bold">
                    {displayValue(order, 'listing_title', 'listing_title_key')}
                  </h2>
                  <p className="font-mono text-xs text-ink/50">
                    {t('listings.orders.reference', { id: order.public_id })} · {formatDate(order.created_at)}
                  </p>
                  <span className="font-mono text-xs text-ink/55">
                    {t('listings.orders.quantity', { count: order.quantity ?? 1 })}
                  </span>
                </div>
                <span className={`min-h-[32px] rounded-full px-3 py-1 text-xs font-bold ${status.className}`}>
                  {t(status.label)}
                </span>
                <span className="font-mono text-sm font-bold tabular">{formatMoney(order.amount_xaf)}</span>
                <Link
                  to={`/listings/${order.listing_public_id}`}
                  className="min-h-[40px] rounded-lg px-2 text-xs font-bold text-blue hover:underline"
                >
                  {t('listings.orders.viewNotice')}
                </Link>
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}
