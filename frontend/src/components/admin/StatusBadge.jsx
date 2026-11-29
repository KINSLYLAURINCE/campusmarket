import { useI18n } from '../../i18n/LocaleContext'

const styles = {
  active: 'bg-blue/10 text-blue',
  paid: 'bg-blue/10 text-blue',
  resolved: 'bg-blue/10 text-blue',
  admin: 'bg-amber/15 text-ink',
  sold: 'bg-ink/10 text-ink/70',
  hidden: 'bg-ink/10 text-ink/70',
  cancelled: 'bg-ink/10 text-ink/70',
  dismissed: 'bg-ink/10 text-ink/70',
  refunded: 'bg-blue/10 text-blue',
  open: 'bg-alert/10 text-alert',
  pending: 'bg-amber/15 text-ink',
  trashed: 'bg-alert/10 text-alert',
  suspended: 'bg-alert/10 text-alert',
  topup: 'bg-blue/10 text-blue',
  payment: 'bg-amber/15 text-ink',
  sale: 'bg-blue/10 text-blue',
  refund: 'bg-blue/10 text-blue',
  refund_debit: 'bg-alert/10 text-alert',
}

export default function StatusBadge({ value }) {
  const { t } = useI18n()
  const status = String(value || 'unknown')
  const style = styles[status] || 'bg-ink/5 text-ink/60'
  const label = t(`adminShell.status.${status}`, { fallback: status })

  return (
    <span className={`rounded-full px-2 py-1 text-xs font-bold capitalize ${style}`}>
      {label}
    </span>
  )
}
