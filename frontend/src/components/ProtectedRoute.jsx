import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import StatePanel from './StatePanel'
import { useI18n } from '../i18n/LocaleContext'

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, status } = useAuth()
  const location = useLocation()
  const { t } = useI18n()

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <StatePanel variant="loading" />
      </div>
    )
  }

  if (!user || user.role === 'guest') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (adminOnly && user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <StatePanel
          variant="error"
          title={t('shell.protected.adminTitle')}
          message={t('shell.protected.adminMessage')}
        />
      </div>
    )
  }

  return children
}
