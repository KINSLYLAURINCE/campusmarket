import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react'
import { useI18n } from '../i18n/LocaleContext'

export default function StatePanel({ variant = 'empty', title, message, onRetry }) {
  const { t } = useI18n()

  if (variant === 'loading') {
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label={t('shell.state.loading')}>
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="slip overflow-hidden">
            <div className="skeleton aspect-[4/3]" />
            <div className="space-y-3 p-4">
              <div className="skeleton h-6 w-28 rounded" />
              <div className="skeleton h-4 w-full rounded" />
              <div className="skeleton h-4 w-2/3 rounded" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  const Icon = variant === 'error' ? AlertTriangle : Inbox

  return (
    <div className="slip flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-ink/5">
        <Icon className="h-6 w-6 text-ink/60" aria-hidden="true" />
      </span>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="max-w-md text-sm text-ink/65">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-primary mt-2" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {t('shell.state.tryAgain')}
        </button>
      )}
    </div>
  )
}
