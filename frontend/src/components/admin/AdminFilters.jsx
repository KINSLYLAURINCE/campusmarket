import { useI18n } from '../../i18n/LocaleContext'

export default function AdminFilters({ children, onSubmit }) {
  const { t } = useI18n()

  return (
    <form
      role="search"
      className="grid gap-3 rounded-xl border border-ink/10 bg-chalk/60 p-4 sm:grid-cols-2 lg:grid-cols-4"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit?.(event)
      }}
    >
      {children}
      <button type="submit" className="btn btn-primary min-h-[42px] self-end">
        {t('adminShell.filters.apply')}
      </button>
    </form>
  )
}
