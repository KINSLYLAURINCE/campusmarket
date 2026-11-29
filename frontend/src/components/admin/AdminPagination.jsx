import { useI18n } from '../../i18n/LocaleContext'

export default function AdminPagination({ meta, onPage }) {
  const { t } = useI18n()

  if (!meta || meta.last_page <= 1) return null

  return (
    <div className="flex items-center justify-between gap-3 pt-4">
      <p className="text-xs text-ink/55">
        {t('adminShell.pagination.summary', {
          current: meta.current_page,
          last: meta.last_page,
          total: meta.total,
        })}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn border border-ink/15"
          disabled={meta.current_page <= 1}
          onClick={() => onPage(meta.current_page - 1)}
        >
          {t('adminShell.pagination.previous')}
        </button>
        <button
          type="button"
          className="btn border border-ink/15"
          disabled={meta.current_page >= meta.last_page}
          onClick={() => onPage(meta.current_page + 1)}
        >
          {t('adminShell.pagination.next')}
        </button>
      </div>
    </div>
  )
}
