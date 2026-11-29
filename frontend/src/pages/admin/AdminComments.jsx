import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import StatePanel from '../../components/StatePanel'
import AdminFilters from '../../components/admin/AdminFilters'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import AdminPagination from '../../components/admin/AdminPagination'
import AdminTable from '../../components/admin/AdminTable'
import ConfirmActionModal from '../../components/admin/ConfirmActionModal'
import { useAuth } from '../../context/AuthContext'
import useAdminResource from '../../hooks/useAdminResource'
import { displayValue, t, useLocaleRefresh } from '../../i18n/LocaleContext'
import { adminComments, deleteAdminComment } from '../../lib/api'
import { formatDate } from '../../lib/format'

export default function AdminComments() {
  useLocaleRefresh()
  const { notify } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [target, setTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const params = Object.fromEntries(searchParams.entries())
  const { data, loading, error, reload } = useAdminResource(adminComments, params)

  function applyFilters(event) {
    const form = new FormData(event.currentTarget)
    const next = {}

    if (form.get('search')) next.search = String(form.get('search'))
    if (form.get('listing_id')) next.listing_id = String(form.get('listing_id'))

    setSearchParams(next)
  }

  async function confirmDelete() {
    if (!target) return
    setBusy(true)
    try {
      await deleteAdminComment(target.id, {})
      notify(t('adminPages.comments.deletedToast'))
      setTarget(null)
      reload()
    } catch (requestError) {
      notify(requestError.message || t('adminPages.comments.deleteError'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={t('adminPages.common.eyebrow')}
        title={t('adminPages.comments.title')}
        description={t('adminPages.comments.description')}
      />

      <AdminFilters onSubmit={applyFilters}>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.comments.searchLabel')}
          <input
            className="field"
            name="search"
            defaultValue={params.search || ''}
            placeholder={t('adminPages.comments.searchPlaceholder')}
          />
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.comments.listingId')}
          <input
            className="field"
            name="listing_id"
            defaultValue={params.listing_id || ''}
            placeholder={t('adminPages.comments.listingIdPlaceholder')}
          />
        </label>
      </AdminFilters>

      {loading && <StatePanel variant="loading" />}

      {error && (
        <StatePanel
          variant="error"
          title={t('adminPages.comments.errorTitle')}
          message={t('adminPages.common.tryAgain')}
          onRetry={reload}
        />
      )}

      {data && (
        <section className="slip space-y-4 p-5">
          <AdminTable
            empty={t('adminPages.comments.empty')}
            columns={[
              {
                key: 'body',
                label: t('adminPages.comments.comment'),
                render: (row) => (
                  <div>
                    <p className="font-bold">{displayValue(row, 'body', 'body_key', 'body_params')}</p>
                    <p className="font-mono text-[11px] text-ink/55">
                      {t('adminPages.comments.commentId', { id: row.id })}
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
                key: 'author_name',
                label: t('adminPages.comments.author'),
                render: (row) => displayValue(row, 'author_name', 'author_name_key'),
              },
              {
                key: 'created_at',
                label: t('adminPages.common.created'),
                render: (row) => formatDate(row.created_at),
              },
              {
                key: 'actions',
                label: t('adminPages.common.actions'),
                render: (row) => (
                  <button
                    type="button"
                    className="text-xs font-bold text-alert underline"
                    aria-label={t('adminPages.comments.deleteAria', { id: row.id })}
                    onClick={() => setTarget(row)}
                  >
                    {t('adminPages.common.delete')}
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
        title={t('adminPages.comments.modalTitle')}
        description={t('adminPages.comments.modalDescription', {
          body: displayValue(target, 'body', 'body_key', 'body_params') || '',
        })}
        confirmLabel={t('adminPages.comments.modalConfirm')}
        tone="danger"
        busy={busy}
        onConfirm={confirmDelete}
        onClose={() => !busy && setTarget(null)}
      />
    </div>
  )
}
