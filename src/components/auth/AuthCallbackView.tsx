import { Navigate } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'
import { useLocale } from '../../i18n/locale'

export function AuthCallbackView() {
  const { t } = useLocale()
  const { user, loading } = useAuth()

  if (loading) return <p className="text-sm text-ink/60">{t.authConfirming}</p>
  if (user) return <Navigate to="/theory" replace />
  return <Navigate to="/login" replace />
}
