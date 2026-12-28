import { Navigate } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'
import { useLocale } from '../../i18n/locale'
import { takeReturnPath } from '../../lib/authReturn'

export function AuthCallbackView() {
  const { t } = useLocale()
  const { user, loading } = useAuth()

  if (loading) return <p className="text-sm text-ink/60">{t.authConfirming}</p>
  if (user) return <Navigate to={takeReturnPath()} replace />
  return <Navigate to="/login" replace />
}
