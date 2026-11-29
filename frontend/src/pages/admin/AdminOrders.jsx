import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import StatePanel from '../../components/StatePanel'
import AdminFilters from '../../components/admin/AdminFilters'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import AdminPagination from '../../components/admin/AdminPagination'
import AdminTable from '../../components/admin/AdminTable'
import ConfirmActionModal from '../../components/admin/ConfirmActionModal'
import StatusBadge from '../../components/admin/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import useAdminResource from '../../hooks/useAdminResource'
import { displayValue, t, useLocaleRefresh } from '../../i18n/LocaleContext'
import { adminOrders, cancelAdminOrder, refundAdminOrder } from '../../lib/api'
import { formatDate, formatMoney } from '../../lib/format'

function createIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() || `refund-${Date.now()}`
}

export default function AdminOrders() {
  useLocaleRefresh()
  const { notify } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [target, setTarget] = useState(null)
  const [reason, setReason] = useState('')
  const [refundKey, setRefundKey] = useState('')
  const [busy, setBusy] = useState(false)
  const params = Object.fromEntries(searchParams.entries())
  const { data, loading, error, reload } = useAdminResource(adminOrders, params)

  function applyFilters(event) {
    const form = new FormData(event.currentTarget)
    const next = {}

    if (form.get('search')) next.search = String(form.get('search'))
    if (form.get('status')) next.status = String(form.get('status'))

    setSearchParams(next)
  }

  function openRefund(order) {
    setTarget({ ...order, type: 'refund' })
    setReason('')
    setRefundKey(createIdempotencyKey())
  }

  function openCancel(order) {
    setTarget({ ...order, type: 'cancel' })
    setReason('')
    setRefundKey('')
  }

  async function confirmAction() {
    if (!target) return
    setBusy(true)
    try {
      if (target.type === 'refund') {
        const result = await refundAdminOrder(target.id, {
          idempotency_key: refundKey,
          reason,
        })
        notify(
          result.replayed
            ? t('adminPages.orders.refundReplayed')
            : t('adminPages.orders.refunded'),
        )
      } else {
        await cancelAdminOrder(target.id, { reason })
        notify(t('adminPages.orders.cancelled'))
      }
      setTarget(null)
      reload()
    } catch (requestError) {
      notify(requestError.message || t('adminPages.orders.updateError'), 'error')
    } finally {
      setBusy(false)
    }
  }

  const isRefund = target?.type === 'refund'

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={t('adminPages.common.eyebrow')}
        title={t('adminPages.orders.title')}
        description={t('adminPages.orders.description')}
      />

      <AdminFilters onSubmit={applyFilters}>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.orders.searchLabel')}
          <input
            className="field"
            name="search"
            defaultValue={params.search || ''}
            placeholder={t('adminPages.orders.searchPlaceholder')}
          />
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.common.status')}
          <select className="field" name="status" defaultValue={params.status || ''}>
            <option value="">{t('adminPages.common.allStatuses')}</option>
            <option value="pending">{t('adminPages.orders.optionPending')}</option>
            <option value="paid">{t('adminPages.orders.optionPaid')}</option>
            <option value="refunded">{t('adminPages.orders.optionRefunded')}</option>
            <option value="cancelled">{t('adminPages.orders.optionCancelled')}</option>
          </select>
        </label>
      </AdminFilters>

      {loading && <StatePanel variant="loading" />}

      {error && (
        <StatePanel
          variant="error"
          title={t('adminPages.orders.errorTitle')}
          message={t('adminPages.common.tryAgain')}
          onRetry={reload}
        />
      )}

      {data && (
        <section className="slip space-y-4 p-5">
          <AdminTable
            empty={t('adminPages.orders.empty')}
            columns={[
              {
                key: 'listing_title',
                label: t('adminPages.orders.order'),
                render: (row) => (
                  <div>
                    <p className="font-bold">{displayValue(row, 'listing_title', 'listing_title_key')}</p>
                    <p className="font-mono text-[11px] text-ink/55">
                      {t('adminPages.orders.orderId', { id: row.id })}
                    </p>
                  </div>
                ),
              },
              {
                key: 'parties',
                label: t('adminPages.orders.buyerSeller'),
                render: (row) =>
                  t('adminPages.orders.parties', {
                    buyer: displayValue(row, 'buyer_name', 'buyer_name_key') || '—',
                    seller: displayValue(row, 'seller_name', 'seller_name_key') || '—',
                  }),
              },
              {
                key: 'quantity',
                label: t('adminPages.orders.quantity'),
                render: (row) => row.quantity,
              },
              {
                key: 'amount_xaf',
                label: t('adminPages.common.amount'),
                render: (row) => formatMoney(row.amount_xaf),
              },
              {
                key: 'status',
                label: t('adminPages.common.status'),
                render: (row) => <StatusBadge value={row.status} />,
              },
              {
                key: 'created_at',
                label: t('adminPages.common.created'),
                render: (row) => formatDate(row.created_at),
              },
              {
                key: 'actions',
                label: t('adminPages.common.actions'),
                render: (row) => {
                  if (row.status === 'pending') {
                    return (
                      <button
                        type="button"
                        className="text-xs font-bold underline"
                        aria-label={t('adminPages.orders.cancelAria', { id: row.id })}
                        onClick={() => openCancel(row)}
                      >
                        {t('adminPages.orders.cancel')}
                      </button>
                    )
                  }

                  if (row.status === 'paid') {
                    return (
                      <button
                        type="button"
                        className="text-xs font-bold text-alert underline"
                        aria-label={t('adminPages.orders.refundAria', { id: row.id })}
                        onClick={() => openRefund(row)}
                      >
                        {t('adminPages.orders.refund')}
                      </button>
                    )
                  }

                  return <span className="text-xs text-ink/45">{t('adminPages.orders.noAction')}</span>
                },
              },
            ]}
            rows={data.data || []}
          />
          <AdminPagination meta={data.meta} onPage={(page) => setSearchParams({ ...params, page })} />
        </section>
      )}

      <ConfirmActionModal
        open={Boolean(target)}
        title={t(isRefund ? 'adminPages.orders.refundTitle' : 'adminPages.orders.cancelTitle')}
        description={t('adminPages.orders.modalDescription', {
          id: target?.id || '',
          title: displayValue(target, 'listing_title', 'listing_title_key') || '',
        })}
        confirmLabel={t(
          isRefund ? 'adminPages.orders.refundConfirm' : 'adminPages.orders.cancelConfirm',
        )}
        tone={isRefund ? 'danger' : 'primary'}
        busy={busy}
        confirmDisabled={isRefund && (!reason.trim() || !refundKey.trim())}
        onConfirm={confirmAction}
        onClose={() => !busy && setTarget(null)}
      >
        {isRefund && (
          <label className="grid gap-1 text-xs font-bold text-ink/60">
            {t('adminPages.orders.idempotencyKey')}
            <input
              className="field font-mono"
              value={refundKey}
              onChange={(event) => setRefundKey(event.target.value)}
              required
            />
          </label>
        )}
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.common.reason')}
          <textarea
            className="field min-h-[90px]"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required={isRefund}
          />
        </label>
      </ConfirmActionModal>
    </div>
  )
}
