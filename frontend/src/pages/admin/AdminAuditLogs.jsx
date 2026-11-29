import { useSearchParams } from 'react-router-dom'
import StatePanel from '../../components/StatePanel'
import AdminFilters from '../../components/admin/AdminFilters'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import AdminPagination from '../../components/admin/AdminPagination'
import AdminTable from '../../components/admin/AdminTable'
import useAdminResource from '../../hooks/useAdminResource'
import { displayValue, t, useLocaleRefresh } from '../../i18n/LocaleContext'
import { adminAuditLogs } from '../../lib/api'
import { formatDate } from '../../lib/format'

export default function AdminAuditLogs() {
  useLocaleRefresh()
  const [searchParams, setSearchParams] = useSearchParams()
  const params = Object.fromEntries(searchParams.entries())
  const { data, loading, error, reload } = useAdminResource(adminAuditLogs, params)

  function applyFilters(event) {
    const form = new FormData(event.currentTarget)
    const next = {}

    if (form.get('search')) next.search = String(form.get('search'))
    if (form.get('action')) next.action = String(form.get('action'))
    if (form.get('from')) next.from = String(form.get('from'))
    if (form.get('to')) next.to = String(form.get('to'))

    setSearchParams(next)
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={t('adminPages.common.eyebrow')}
        title={t('adminPages.audit.title')}
        description={t('adminPages.audit.description')}
      />

      <AdminFilters onSubmit={applyFilters}>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.audit.searchLabel')}
          <input
            className="field"
            name="search"
            defaultValue={params.search || ''}
            placeholder={t('adminPages.audit.searchPlaceholder')}
          />
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.common.action')}
          <input
            className="field"
            name="action"
            defaultValue={params.action || ''}
            placeholder={t('adminPages.audit.actionPlaceholder')}
          />
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.audit.from')}
          <input className="field" type="date" name="from" defaultValue={params.from || ''} />
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.audit.to')}
          <input className="field" type="date" name="to" defaultValue={params.to || ''} />
        </label>
      </AdminFilters>

      {loading && <StatePanel variant="loading" />}

      {error && (
        <StatePanel
          variant="error"
          title={t('adminPages.audit.errorTitle')}
          message={t('adminPages.common.tryAgain')}
          onRetry={reload}
        />
      )}

      {data && (
        <section className="slip space-y-4 p-5">
          <AdminTable
            empty={t('adminPages.audit.empty')}
            columns={[
              {
                key: 'created_at',
                label: t('adminPages.common.time'),
                render: (row) => formatDate(row.created_at),
              },
              {
                key: 'action',
                label: t('adminPages.common.action'),
                render: (row) => (
                  <span className="font-mono font-bold">{displayValue(row, 'action', 'action_key')}</span>
                ),
              },
              {
                key: 'actor_name',
                label: t('adminPages.common.actor'),
                render: (row) => displayValue(row, 'actor_name', 'actor_name_key') || row.actor || '—',
              },
              {
                key: 'target',
                label: t('adminPages.common.target'),
                render: (row) =>
                  row.target_type
                    ? t('adminPages.common.targetReference', {
                        type: t(`adminPages.common.targetType.${row.target_type}`, {
                          fallback: row.target_type,
                        }),
                        id: row.target_id,
                      })
                    : row.target || '—',
              },
              {
                key: 'meta',
                label: t('adminPages.audit.details'),
                render: (row) => (
                  <span className="font-mono text-xs text-ink/60">
                    {row.meta && Object.keys(row.meta).length
                      ? JSON.stringify(row.meta)
                      : '—'}
                  </span>
                ),
              },
            ]}
            rows={data.data || []}
          />
          <AdminPagination meta={data.meta} onPage={(page) => setSearchParams({ ...params, page })} />
        </section>
      )}
    </div>
  )
}
