import { useEffect, useState } from 'react'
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
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { displayValue, t, useLocaleRefresh } from '../../i18n/LocaleContext'
import {
  adminUsers,
  suspendAdminUser,
  unsuspendAdminUser,
  updateAdminUserRole,
  updateAdminUserVerification,
} from '../../lib/api'
import { formatDate } from '../../lib/format'

export default function AdminUsers() {
  useLocaleRefresh()
  const { notify } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [action, setAction] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const debouncedSearch = useDebouncedValue(search)
  const params = Object.fromEntries(searchParams.entries())
  const { data, loading, error, reload } = useAdminResource(adminUsers, params)

  useEffect(() => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (debouncedSearch) next.set('search', debouncedSearch)
        else next.delete('search')
        return next.toString() === previous.toString() ? previous : next
      },
      { replace: true },
    )
  }, [debouncedSearch, setSearchParams])

  async function changeRole(user, role) {
    try {
      await updateAdminUserRole(user.public_id, role)
      const roleValueKey =
        role === 'admin'
          ? 'adminPages.users.roleAdminValue'
          : role === 'member'
            ? 'adminPages.users.roleMemberValue'
            : null
      notify(
        t('adminPages.users.roleChanged', {
          name: displayValue(user, 'name', 'name_key'),
          role: roleValueKey ? t(roleValueKey) : role,
        }),
      )
      reload()
    } catch (requestError) {
      notify(requestError.message || t('adminPages.users.roleChangeError'), 'error')
    }
  }

  async function changeVerification(user) {
    try {
      await updateAdminUserVerification(user.public_id, !user.is_verified)
      notify(t('adminPages.users.verificationChanged', { name: displayValue(user, 'name', 'name_key') }))
      reload()
    } catch (requestError) {
      notify(requestError.message || t('adminPages.users.verificationError'), 'error')
    }
  }

  function openAction(user, type) {
    setAction({ ...user, type })
    setReason('')
  }

  async function confirmAction() {
    if (!action) return
    setBusy(true)
    try {
      if (action.type === 'suspend') {
        await suspendAdminUser(action.id, { reason })
        notify(t('adminPages.users.suspended', { name: displayValue(action, 'name', 'name_key') }))
      } else {
        await unsuspendAdminUser(action.id, { reason })
        notify(t('adminPages.users.unsuspended', { name: displayValue(action, 'name', 'name_key') }))
      }
      setAction(null)
      reload()
    } catch (requestError) {
      notify(requestError.message || t('adminPages.users.accountError'), 'error')
    } finally {
      setBusy(false)
    }
  }

  function applyFilters(event) {
    const form = new FormData(event.currentTarget)
    const next = {}

    if (form.get('search')) next.search = String(form.get('search'))
    if (form.get('role')) next.role = String(form.get('role'))
    if (form.get('verified')) next.verified = String(form.get('verified'))
    if (form.get('suspended')) next.suspended = String(form.get('suspended'))

    setSearchParams(next)
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={t('adminPages.common.eyebrow')}
        title={t('adminPages.users.title')}
        description={t('adminPages.users.description')}
      />

      <AdminFilters onSubmit={applyFilters}>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.users.searchLabel')}
          <input
            className="field"
            name="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('adminPages.common.nameOrEmail')}
          />
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.users.roleLabel')}
          <select className="field" name="role" defaultValue={params.role || ''}>
            <option value="">{t('adminPages.users.allRoles')}</option>
            <option value="member">{t('adminPages.common.member')}</option>
            <option value="admin">{t('adminPages.common.admin')}</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.users.verificationLabel')}
          <select className="field" name="verified" defaultValue={params.verified || ''}>
            <option value="">{t('adminPages.common.any')}</option>
            <option value="true">{t('adminPages.common.verified')}</option>
            <option value="false">{t('adminPages.common.unverified')}</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.common.status')}
          <select className="field" name="suspended" defaultValue={params.suspended || ''}>
            <option value="">{t('adminPages.common.any')}</option>
            <option value="false">{t('adminPages.common.active')}</option>
            <option value="true">{t('adminPages.common.suspended')}</option>
          </select>
        </label>
      </AdminFilters>

      {loading && <StatePanel variant="loading" />}

      {error && (
        <StatePanel
          variant="error"
          title={t('adminPages.users.errorTitle')}
          message={t('adminPages.common.tryAgain')}
          onRetry={reload}
        />
      )}

      {data && (
        <section className="slip space-y-4 p-5">
          <AdminTable
            empty={t('adminPages.users.empty')}
            columns={[
              {
                key: 'name',
                label: t('adminPages.common.user'),
                render: (row) => (
                  <div>
                    <p className="font-bold">{displayValue(row, 'name', 'name_key')}</p>
                    <p className="font-mono text-[11px] text-ink/55">{row.email}</p>
                  </div>
                ),
              },
              {
                key: 'phone_masked',
                label: t('adminPages.users.phone'),
                render: (row) => <span className="font-mono text-xs">{row.phone_masked}</span>,
              },
              {
                key: 'role',
                label: t('adminPages.users.roleLabel'),
                render: (row) => (
                  <select
                    className="field min-h-[38px] py-1 text-xs font-bold"
                    value={row.role}
                    aria-label={t('adminPages.users.roleFor', { name: displayValue(row, 'name', 'name_key') })}
                    onChange={(event) => changeRole(row, event.target.value)}
                  >
                    <option value="member">{t('adminPages.common.member')}</option>
                    <option value="admin">{t('adminPages.common.admin')}</option>
                  </select>
                ),
              },
              {
                key: 'is_verified',
                label: t('adminPages.users.verificationLabel'),
                render: (row) => (
                  <button
                    type="button"
                    className="text-xs font-bold underline"
                    aria-label={t(row.is_verified ? 'adminPages.users.unverify' : 'adminPages.users.verify', {
                      name: displayValue(row, 'name', 'name_key'),
                    })}
                    onClick={() => changeVerification(row)}
                  >
                    {t(row.is_verified ? 'adminPages.common.verified' : 'adminPages.common.unverified')}
                  </button>
                ),
              },
              {
                key: 'status',
                label: t('adminPages.common.status'),
                render: (row) => (
                  <StatusBadge value={row.suspended ? 'suspended' : 'active'} />
                ),
              },
              {
                key: 'created_at',
                label: t('adminPages.users.joined'),
                render: (row) => formatDate(row.created_at),
              },
              {
                key: 'actions',
                label: t('adminPages.common.actions'),
                render: (row) => (
                  <button
                    type="button"
                    className="text-xs font-bold text-alert underline"
                    aria-label={t(row.suspended ? 'adminPages.users.unsuspend' : 'adminPages.users.suspend', {
                      name: displayValue(row, 'name', 'name_key'),
                    })}
                    onClick={() => openAction(row, row.suspended ? 'unsuspend' : 'suspend')}
                  >
                    {t(row.suspended ? 'adminPages.users.unsuspendAction' : 'adminPages.users.suspendAction')}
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
        open={Boolean(action)}
        title={t(action?.type === 'suspend' ? 'adminPages.users.suspendTitle' : 'adminPages.users.unsuspendTitle')}
        description={
          action
            ? t(
                action.type === 'suspend'
                  ? 'adminPages.users.suspendDescription'
                  : 'adminPages.users.unsuspendDescription',
                { name: displayValue(action, 'name', 'name_key') },
              )
            : ''
        }
        confirmLabel={t(
          action?.type === 'suspend' ? 'adminPages.users.suspendConfirm' : 'adminPages.users.unsuspendConfirm',
        )}
        tone={action?.type === 'suspend' ? 'danger' : 'primary'}
        busy={busy}
        confirmDisabled={action?.type === 'suspend' && !reason.trim()}
        onConfirm={confirmAction}
        onClose={() => !busy && setAction(null)}
      >
        <label className="grid gap-1 text-xs font-bold text-ink/60">
          {t('adminPages.common.reason')}
          <textarea
            className="field min-h-[90px]"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t('adminPages.users.reasonPlaceholder')}
            required={action?.type === 'suspend'}
          />
        </label>
      </ConfirmActionModal>
    </div>
  )
}
