import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth, type AuthErrorCode } from '../../auth/AuthProvider'
import { useLocale } from '../../i18n/locale'
import type { Messages } from '../../i18n/messages'
import { rememberReturnPath, safeReturnPath, takeReturnPath } from '../../lib/authReturn'

type AuthMode = 'login' | 'register'

function errorMessage(t: Messages, code: AuthErrorCode) {
  if (code === 'unavailable') return t.authUnavailable
  if (code === 'invalidCredentials') return t.authInvalidCredentials
  if (code === 'emailTaken') return t.authEmailTaken
  if (code === 'weakPassword') return t.authWeakPassword
  if (code === 'invalidEmail') return t.authInvalidEmail
  if (code === 'unconfirmed') return t.authUnconfirmed
  return t.authGeneric
}

function returnPathFromLocation(state: unknown, search: string) {
  const fromState = state && typeof state === 'object' && 'from' in state ? (state as { from?: unknown }).from : undefined
  const fromQuery = new URLSearchParams(search).get('next')
  return safeReturnPath(fromState ?? fromQuery)
}

export function AuthView({ mode }: { mode: AuthMode }) {
  const { t } = useLocale()
  const { user, loading, configured, signIn, signUp, resendConfirmation } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<AuthErrorCode | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const isLogin = mode === 'login'
  const formMessage = error ? errorMessage(t, error) : !configured ? t.authUnavailable : null
  const returnTo = returnPathFromLocation(location.state, location.search)

  useEffect(() => {
    if (returnTo === '/theory') return
    rememberReturnPath(returnTo)
  }, [returnTo])

  if (!loading && user) return <Navigate to={returnTo !== '/theory' ? returnTo : takeReturnPath()} replace />

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextEmail = email.trim()
    setError(null)
    setNotice(null)
    setSubmitting(true)

    if (isLogin) {
      const result = await signIn(nextEmail, password)
      setSubmitting(false)
      if (!result.ok) {
        setError(result.error)
        return
      }
      navigate(takeReturnPath(returnTo))
      return
    }

    const result = await signUp(nextEmail, password)
    setSubmitting(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    if (result.pendingConfirmation) {
      setPendingEmail(nextEmail)
      return
    }
    navigate(takeReturnPath(returnTo))
  }

  async function onResend() {
    const target = pendingEmail ?? email.trim()
    if (!target || submitting) return

    setError(null)
    setNotice(null)
    setSubmitting(true)
    const result = await resendConfirmation(target)
    setSubmitting(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setNotice(t.authResent)
  }

  if (pendingEmail) {
    return (
      <div className="mx-auto w-full max-w-md">
        <header className="mb-6">
          <h1 className="font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
            {t.register}
          </h1>
        </header>
        <div className="rounded-lg border border-line/70 bg-paper p-5 sm:p-6">
          <p className="text-sm text-ink/80">{t.authCheckEmail}</p>
          {error && <p className="mt-4 text-sm text-clay">{errorMessage(t, error)}</p>}
          {notice && <p className="mt-4 text-sm text-ink/70">{notice}</p>}
          <button
            type="button"
            onClick={() => void onResend()}
            disabled={submitting}
            className="mt-5 w-full rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-clay disabled:opacity-60"
          >
            {t.authResend}
          </button>
        </div>
        <p className="mt-4 text-sm text-ink/60">
          {t.haveAccount}{' '}
          <Link
            to="/login"
            state={location.state}
            className="text-ink underline decoration-ink/30 underline-offset-2 hover:decoration-ink"
          >
            {t.login}
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <header className="mb-6">
        <h1 className="font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
          {isLogin ? t.login : t.register}
        </h1>
      </header>

      <form
        onSubmit={(event) => void onSubmit(event)}
        className="rounded-lg border border-line/70 bg-paper p-5 sm:p-6"
      >
        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm text-ink/70">{t.email}</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-md border border-line bg-sand/60 px-3 py-2.5 text-ink outline-none transition-colors focus:border-ink/30"
          />
        </label>

        <label className="mb-5 block">
          <span className="mb-1.5 block text-sm text-ink/70">{t.password}</span>
          <input
            type="password"
            name="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-md border border-line bg-sand/60 px-3 py-2.5 text-ink outline-none transition-colors focus:border-ink/30"
          />
        </label>

        {formMessage && <p className="mb-4 text-sm text-clay">{formMessage}</p>}
        {notice && <p className="mb-4 text-sm text-ink/70">{notice}</p>}

        <button
          type="submit"
          disabled={submitting || loading}
          className="w-full rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-clay disabled:opacity-60"
        >
          {isLogin ? t.login : t.register}
        </button>

        {isLogin && error === 'unconfirmed' && (
          <button
            type="button"
            onClick={() => void onResend()}
            disabled={submitting}
            className="mt-3 w-full text-sm text-ink/60 underline decoration-ink/30 underline-offset-2 hover:text-ink hover:decoration-ink"
          >
            {t.authResend}
          </button>
        )}
      </form>

      <p className="mt-4 text-sm text-ink/60">
        {isLogin ? t.needAccount : t.haveAccount}{' '}
        <Link
          to={isLogin ? '/register' : '/login'}
          state={location.state}
          className="text-ink underline decoration-ink/30 underline-offset-2 hover:decoration-ink"
        >
          {isLogin ? t.register : t.login}
        </Link>
      </p>
    </div>
  )
}
