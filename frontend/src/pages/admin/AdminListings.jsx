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
import {
  adminListings,
  deleteAdminListing,
  restoreAdminListing,
  updateAdminListingStatus,
} from '../../lib/api'
import { formatDate, formatMoney } from '../../lib/format'

const statusValueKeys = {
  active: 'adminPages.listings.statusActiveValue',
  sold: 'adminPages.listings.statusSoldValue',
  hidden: 'adminPages.listings.statusHiddenValue',
}

export default function AdminListings() {
  useLocaleRefresh()
  const { notify } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [target, setTarget] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const params = Object.fromEntries(searchParams.entries())
  const { data, loading, error, reload } = useAdminResource(adminListings, params)

  function applyFilters(event) {
    const form = new FormData(event.currentTarget)
    const next = {}

    if (form.get('search')) next.search = String(form.get('search'))
    if (form.get('status')) next.status = String(form.get('status'))
    if (form.get('reported')) next.reported = 'true'
    if (form.get('trashed')) next.trashed = 'true'

    setSearchParams(next)
  }

  async function changeStatus(listing, status) {
    try {
      await updateAdminListingStatus(listing.id, { status })
      const statusKey = statusValueKeys[status]
      notify(
        t('adminPages.listings.statusChanged', {
          status: statusKey ? t(statusKey) : status,
        }),
      )
      reload()
    } catch (requestError) {
      notify(requestError.message || t('adminPages.listings.statusError'), 'error')
    }
  }

  async function confirmDelete() {
    if (!target) return
    setBusy(true)
    try {
      await deleteAdminListing(target.id, { reason })
      notify(t('adminPages.listings.deleted'))
      setTarget(null)
      reload()
    } catch (requestError) {
      notify(requestError.message || t('adminPages.listings.deleteError'), 'error')
    } finally {
      setBusy(false)
    }
  }

  async function restore(listing) {
    try {
      await restoreAdminListing(listing.id, {})
      notify(t('adminPages.listings.restored'))
      reload()
    } catch (requestError) {
      notify(requestError.message || t('adminPages.listings.restoreError'), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={t('adminPages.common.eyebrow')}
        title={t('adminPages.listings.title')}
        description={t('adminPages.listings.description')}
      />

      <AdminFilters onSubmit={applyFilters}>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.listings.searchLabel')}
          <input
            className="field"
            name="search"
            defaultValue={params.search || ''}
            placeholder={t('adminPages.listings.searchPlaceholder')}
          />
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.common.status')}
          <select className="field" name="status" defaultValue={params.status || ''}>
            <option value="">{t('adminPages.common.allStatuses')}</option>
            <option value="active">{t('adminPages.common.active')}</option>
            <option value="sold">{t('adminPages.listings.optionSold')}</option>
            <option value="hidden">{t('adminPages.listings.optionHidden')}</option>
          </select>
        </label>
        <label className="flex items-end gap-2 pb-3 text-xs font-bold text-ink/60">
          <input
            type="checkbox"
            name="reported"
            className="h-4 w-4"
            defaultChecked={params.reported === 'true'}
          />
          {t('adminPages.listings.reportedOnly')}
        </label>
        <label className="flex items-end gap-2 pb-3 text-xs font-bold text-ink/60">
          <input
            type="checkbox"
            name="trashed"
            className="h-4 w-4"
            defaultChecked={params.trashed === 'true'}
          />
          {t('adminPages.listings.showRemoved')}
        </label>
      </AdminFilters>

      {loading && <StatePanel variant="loading" />}

      {error && (
        <StatePanel
          variant="error"
          title={t('adminPages.listings.errorTitle')}
          message={t('adminPages.common.tryAgain')}
          onRetry={reload}
        />
      )}

      {data && (
        <section className="slip space-y-4 p-5">
          <AdminTable
            empty={t('adminPages.listings.empty')}
            columns={[
              {
                key: 'title',
                label: t('adminPages.listings.notice'),
                render: (row) => (
                  <div>
                    <p className="font-bold">{displayValue(row, 'title', 'title_key')}</p>
                    <p className="font-mono text-[11px] text-ink/55">
                      {displayValue(row, 'seller_name', 'seller_name_key') || t('adminPages.listings.sellerFallback', { id: row.seller_id })}
                    </p>
                  </div>
                ),
              },
              {
                key: 'price_xaf',
                label: t('adminPages.listings.price'),
                render: (row) => formatMoney(row.price_xaf),
              },
              {
                key: 'stock',
                label: t('adminPages.listings.stock'),
                render: (row) =>
                  t('adminPages.listings.stockValue', {
                    available: row.quantity,
                    sold: row.quantity_sold,
                  }),
              },
              {
                key: 'reports_count',
                label: t('adminPages.listings.reports'),
                render: (row) => t('adminPages.listings.reportCount', { count: row.reports_count }),
              },
              {
                key: 'status',
                label: t('adminPages.common.status'),
                render: (row) => <StatusBadge value={row.trashed ? 'trashed' : row.status} />,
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
                  if (row.trashed) {
                    return (
                      <button
                        type="button"
                        className="text-xs font-bold underline"
                        aria-label={t('adminPages.listings.restoreAria', { title: displayValue(row, 'title', 'title_key') })}
                        onClick={() => restore(row)}
                      >
                        {t('adminPages.listings.restore')}
                      </button>
                    )
                  }

                  return (
                    <div className="flex flex-wrap gap-3">
                      {row.status === 'active' ? (
                        <button
                          type="button"
                          className="text-xs font-bold underline"
                          aria-label={t('adminPages.listings.hideAria', { title: displayValue(row, 'title', 'title_key') })}
                          onClick={() => changeStatus(row, 'hidden')}
                        >
                          {t('adminPages.listings.hide')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="text-xs font-bold underline"
                          aria-label={t('adminPages.listings.activateAria', { title: displayValue(row, 'title', 'title_key') })}
                          onClick={() => changeStatus(row, 'active')}
                        >
                          {t('adminPages.listings.activate')}
                        </button>
                      )}
                      <button
                        type="button"
                        className="text-xs font-bold text-alert underline"
                        aria-label={t('adminPages.listings.deleteAria', { title: displayValue(row, 'title', 'title_key') })}
                        onClick={() => {
                          setTarget(row)
                          setReason('')
                        }}
                      >
                        {t('adminPages.common.delete')}
                      </button>
                    </div>
                  )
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
        title={t('adminPages.listings.modalTitle')}
        description={t('adminPages.listings.modalDescription', {
          title: displayValue(target, 'title', 'title_key') || '',
        })}
        confirmLabel={t('adminPages.listings.modalConfirm')}
        tone="danger"
        busy={busy}
        onConfirm={confirmDelete}
        onClose={() => !busy && setTarget(null)}
      >
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.common.reason')}
          <textarea
            className="field min-h-[90px]"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
      </ConfirmActionModal>
    </div>
  )
}
