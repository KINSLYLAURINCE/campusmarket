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
import { adminReports, reopenAdminReport, resolveAdminReport } from '../../lib/api'
import { formatDate } from '../../lib/format'

const resolutionValueKeys = {
  resolved: 'adminPages.reports.resolutionResolvedValue',
  dismissed: 'adminPages.reports.resolutionDismissedValue',
}

export default function AdminReports() {
  useLocaleRefresh()
  const { notify } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [target, setTarget] = useState(null)
  const [resolution, setResolution] = useState('resolved')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const params = Object.fromEntries(searchParams.entries())
  const { data, loading, error, reload } = useAdminResource(adminReports, params)

  function applyFilters(event) {
    const form = new FormData(event.currentTarget)
    const next = {}

    if (form.get('search')) next.search = String(form.get('search'))
    if (form.get('status')) next.status = String(form.get('status'))

    setSearchParams(next)
  }

  async function confirmResolve() {
    if (!target) return
    setBusy(true)
    try {
      await resolveAdminReport(target.id, {
        resolution,
        resolution_note: note,
      })
      const resolutionKey = resolutionValueKeys[resolution]
      notify(
        t('adminPages.reports.resolvedToast', {
          resolution: resolutionKey ? t(resolutionKey) : resolution,
        }),
      )
      setTarget(null)
      reload()
    } catch (requestError) {
      notify(requestError.message || t('adminPages.reports.resolveError'), 'error')
    } finally {
      setBusy(false)
    }
  }

  async function reopen(report) {
    try {
      await reopenAdminReport(report.id, {})
      notify(t('adminPages.reports.reopenedToast'))
      reload()
    } catch (requestError) {
      notify(requestError.message || t('adminPages.reports.reopenError'), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={t('adminPages.common.eyebrow')}
        title={t('adminPages.reports.title')}
        description={t('adminPages.reports.description')}
      />

      <AdminFilters onSubmit={applyFilters}>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.reports.searchLabel')}
          <input
            className="field"
            name="search"
            defaultValue={params.search || ''}
            placeholder={t('adminPages.reports.searchPlaceholder')}
          />
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.common.status')}
          <select className="field" name="status" defaultValue={params.status || ''}>
            <option value="">{t('adminPages.common.allStatuses')}</option>
            <option value="open">{t('adminPages.reports.optionOpen')}</option>
            <option value="resolved">{t('adminPages.common.resolved')}</option>
            <option value="dismissed">{t('adminPages.common.dismissed')}</option>
          </select>
        </label>
      </AdminFilters>

      {loading && <StatePanel variant="loading" />}

      {error && (
        <StatePanel
          variant="error"
          title={t('adminPages.reports.errorTitle')}
          message={t('adminPages.common.tryAgain')}
          onRetry={reload}
        />
      )}

      {data && (
        <section className="slip space-y-4 p-5">
          <AdminTable
            empty={t('adminPages.reports.empty')}
            columns={[
              {
                key: 'reason',
                label: t('adminPages.reports.reason'),
                render: (row) => (
                  <div>
                    <p className="font-bold">
                      {displayValue(row, 'reason', 'reason_key') || t('adminPages.reports.noReason')}
                    </p>
                    <p className="font-mono text-[11px] text-ink/55">
                      {t('adminPages.reports.reportId', { id: row.id })}
                    </p>
                  </div>
                ),
              },
              {
                key: 'listing_title',
                label: t('adminPages.common.listing'),
                render: (row) => displayValue(row, 'listing_title', 'listing_title_key'),
              },
              {
                key: 'reporter_name',
                label: t('adminPages.reports.reporter'),
                render: (row) => displayValue(row, 'reporter_name', 'reporter_name_key'),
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
                render: (row) =>
                  row.status === 'open' ? (
                    <button
                      type="button"
                      className="text-xs font-bold underline"
                      aria-label={t('adminPages.reports.resolveAria', { id: row.id })}
                      onClick={() => {
                        setTarget(row)
                        setResolution('resolved')
                        setNote('')
                      }}
                    >
                      {t('adminPages.reports.resolve')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="text-xs font-bold underline"
                      aria-label={t('adminPages.reports.reopenAria', { id: row.id })}
                      onClick={() => reopen(row)}
                    >
                      {t('adminPages.reports.reopen')}
                    </button>
                  ),
              },
            ]}
            rows={data.data || []}
          />
          <AdminPagination meta={data.meta} onPage={(page) => setSearchParams({ ...params, page })} />
        </section>
      )}

      <ConfirmActionModal
        open={Boolean(target)}
        title={t('adminPages.reports.modalTitle')}
        description={t('adminPages.reports.modalDescription', {
          id: target?.id || '',
          title: displayValue(target, 'listing_title', 'listing_title_key') || '',
        })}
        confirmLabel={t('adminPages.reports.modalConfirm')}
        busy={busy}
        confirmDisabled={!note.trim()}
        onConfirm={confirmResolve}
        onClose={() => !busy && setTarget(null)}
      >
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.reports.resolution')}
          <select
            className="field"
            value={resolution}
            onChange={(event) => setResolution(event.target.value)}
          >
            <option value="resolved">{t('adminPages.common.resolved')}</option>
            <option value="dismissed">{t('adminPages.common.dismissed')}</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.common.note')}
          <textarea
            className="field min-h-[90px]"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            required
          />
        </label>
      </ConfirmActionModal>
    </div>
  )
}
