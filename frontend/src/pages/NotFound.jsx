import { Link } from 'react-router-dom'
import StatePanel from '../components/StatePanel'
import { t, useLocaleRefresh } from '../i18n/LocaleContext'

export default function NotFound() {
  useLocaleRefresh()
  return (
    <div className="mx-auto max-w-3xl py-10">
      <StatePanel
        variant="error"
        title={t('browse.notFound.title')}
        message={t('browse.notFound.message')}
      />
      <div className="mt-5 text-center">
        <Link to="/" className="btn btn-primary">
          {t('browse.notFound.returnToBoard')}
        </Link>
      </div>
    </div>
  )
}
