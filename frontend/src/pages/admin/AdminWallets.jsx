import { useSearchParams } from 'react-router-dom'
import StatePanel from '../../components/StatePanel'
import AdminFilters from '../../components/admin/AdminFilters'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import AdminPagination from '../../components/admin/AdminPagination'
import AdminTable from '../../components/admin/AdminTable'
import StatusBadge from '../../components/admin/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import useAdminResource from '../../hooks/useAdminResource'
import { displayValue, t, useLocaleRefresh } from '../../i18n/LocaleContext'
import { adminTransactions, adminWallets } from '../../lib/api'
import { formatDate } from '../../lib/format'

function xaf(value) {
  return t('adminPages.wallets.currency', { amount: Number(value) || 0 })
}

function setParam(searchParams, key, value) {
  const text = String(value || '').trim()

  if (text) searchParams.set(key, text)
  else searchParams.delete(key)
}

export default function AdminWallets() {
  useLocaleRefresh()
  const { notify } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const walletSearch = searchParams.get('wallet_search') || ''
  const transactionSearch = searchParams.get('transaction_search') || ''
  const walletParams = {}
  const transactionParams = {}

  if (walletSearch) walletParams.search = walletSearch
  if (searchParams.get('wallet_page')) walletParams.page = searchParams.get('wallet_page')
  if (transactionSearch) transactionParams.search = transactionSearch
  if (searchParams.get('transaction_page')) {
    transactionParams.page = searchParams.get('transaction_page')
  }

  const wallets = useAdminResource(adminWallets, walletParams)
  const transactions = useAdminResource(adminTransactions, transactionParams)

  function applyFilters(event) {
    const form = new FormData(event.currentTarget)

    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      setParam(next, 'wallet_search', form.get('wallet_search'))
      setParam(next, 'transaction_search', form.get('transaction_search'))
      next.delete('wallet_page')
      next.delete('transaction_page')
      return next
    })
  }

  function retry() {
    notify(t('adminPages.wallets.retryToast'))
    wallets.reload()
    transactions.reload()
  }

  const loading = wallets.loading || transactions.loading
  const error = wallets.error || transactions.error

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={t('adminPages.common.eyebrow')}
        title={t('adminPages.wallets.title')}
        description={t('adminPages.wallets.description')}
      />

      <AdminFilters onSubmit={applyFilters}>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.wallets.searchWallets')}
          <input
            className="field"
            name="wallet_search"
            defaultValue={walletSearch}
            placeholder={t('adminPages.common.nameOrEmail')}
          />
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.wallets.searchTransactions')}
          <input
            className="field"
            name="transaction_search"
            defaultValue={transactionSearch}
            placeholder={t('adminPages.wallets.referencePlaceholder')}
          />
        </label>
      </AdminFilters>

      {loading && <StatePanel variant="loading" />}

      {error && (
        <StatePanel
          variant="error"
          title={t('adminPages.wallets.errorTitle')}
          message={t('adminPages.common.tryAgain')}
          onRetry={retry}
        />
      )}

      {!loading && !error && (
        <>
          <section className="slip space-y-4 p-5">
            <div>
              <h2 className="text-lg font-bold">{t('adminPages.wallets.balancesTitle')}</h2>
              <p className="text-sm text-ink/60">{t('adminPages.wallets.balancesHint')}</p>
            </div>
            <AdminTable
              empty={t('adminPages.wallets.balancesEmpty')}
              columns={[
                {
                  key: 'user_name',
                  label: t('adminPages.wallets.owner'),
                  render: (row) => (
                    <div>
                      <p className="font-bold">{displayValue(row, 'user_name', 'user_name_key')}</p>
                      <p className="font-mono text-[11px] text-ink/55">{row.user_email}</p>
                    </div>
                  ),
                },
                {
                  key: 'balance_xaf',
                  label: t('adminPages.wallets.balance'),
                  render: (row) => <span className="font-mono font-bold">{xaf(row.balance_xaf)}</span>,
                },
              ]}
              rows={wallets.data?.data || []}
            />
            <AdminPagination
              meta={wallets.data?.meta}
              onPage={(page) =>
                setSearchParams((previous) => {
                  const next = new URLSearchParams(previous)
                  next.set('wallet_page', page)
                  return next
                })
              }
            />
          </section>

          <section className="slip space-y-4 p-5">
            <div>
              <h2 className="text-lg font-bold">{t('adminPages.wallets.transactionsTitle')}</h2>
              <p className="text-sm text-ink/60">{t('adminPages.wallets.transactionsHint')}</p>
            </div>
            <AdminTable
              empty={t('adminPages.wallets.transactionsEmpty')}
              columns={[
                {
                  key: 'user_name',
                  label: t('adminPages.common.user'),
                  render: (row) => displayValue(row, 'user_name', 'user_name_key') || '—',
                },
                {
                  key: 'type',
                  label: t('adminPages.wallets.type'),
                  render: (row) => <StatusBadge value={row.type} />,
                },
                {
                  key: 'reference',
                  label: t('adminPages.wallets.reference'),
                  render: (row) => <span className="font-mono text-xs">{row.reference}</span>,
                },
                {
                  key: 'amount_xaf',
                  label: t('adminPages.common.amount'),
                  render: (row) => <span className="font-mono">{xaf(row.amount_xaf)}</span>,
                },
                {
                  key: 'balance_after_xaf',
                  label: t('adminPages.wallets.balanceAfter'),
                  render: (row) => (
                    <span className="font-mono">
                      {t('adminPages.wallets.after', { amount: xaf(row.balance_after_xaf) })}
                    </span>
                  ),
                },
                {
                  key: 'created_at',
                  label: t('adminPages.common.created'),
                  render: (row) => formatDate(row.created_at),
                },
              ]}
              rows={transactions.data?.data || []}
            />
            <AdminPagination
              meta={transactions.data?.meta}
              onPage={(page) =>
                setSearchParams((previous) => {
                  const next = new URLSearchParams(previous)
                  next.set('transaction_page', page)
                  return next
                })
              }
            />
          </section>
        </>
      )}
    </div>
  )
}
