import StatePanel from '../../components/StatePanel'
import AdminMetricCard from '../../components/admin/AdminMetricCard'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import AdminTable from '../../components/admin/AdminTable'
import useAdminResource from '../../hooks/useAdminResource'
import { displayValue, t, useLocaleRefresh } from '../../i18n/LocaleContext'
import { adminDashboard } from '../../lib/api'
import { formatDate, formatMoney } from '../../lib/format'

export default function AdminOverview() {
  useLocaleRefresh()
  const { data, loading, error, reload } = useAdminResource(adminDashboard, {})

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={t('adminPages.common.eyebrow')}
        title={t('adminPages.overview.title')}
        description={t('adminPages.overview.description')}
      />

      {loading && <StatePanel variant="loading" />}

      {error && (
        <StatePanel
          variant="error"
          title={t('adminPages.overview.errorTitle')}
          message={t('adminPages.overview.errorMessage')}
          onRetry={reload}
        />
      )}

      {data && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label={t('adminPages.overview.metricsLabel')}>
            <AdminMetricCard
              label={t('adminPages.overview.metricUsers')}
              value={data.users}
              hint={t('adminPages.overview.metricUsersHint')}
            />
            <AdminMetricCard
              label={t('adminPages.overview.metricListings')}
              value={data.listings}
              hint={t('adminPages.overview.metricListingsHint')}
            />
            <AdminMetricCard
              label={t('adminPages.overview.metricOrders')}
              value={data.orders}
              hint={t('adminPages.overview.metricOrdersHint')}
            />
            <AdminMetricCard
              label={t('adminPages.overview.metricReports')}
              value={data.reports}
              hint={t('adminPages.overview.metricReportsHint')}
            />
            <AdminMetricCard
              label={t('adminPages.overview.metricPendingReports')}
              value={data.pending_reports}
              hint={t('adminPages.overview.metricPendingReportsHint')}
            />
            <AdminMetricCard
              label={t('adminPages.overview.metricTotalBalance')}
              value={formatMoney(data.total_balance_xaf)}
              hint={t('adminPages.overview.metricTotalBalanceHint')}
            />
          </section>

          <section className="slip space-y-4 p-5">
            <div>
              <h2 className="text-lg font-bold">{t('adminPages.overview.recentActivityTitle')}</h2>
              <p className="text-sm text-ink/60">{t('adminPages.overview.recentActivityHint')}</p>
            </div>
            <AdminTable
              empty={t('adminPages.overview.empty')}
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
              ]}
              rows={data.recent_audit_logs?.data || []}
            />
          </section>
        </>
      )}
    </div>
  )
}
