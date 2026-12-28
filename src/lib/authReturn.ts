const STORAGE_KEY = 'guitaraki-auth-from'

export function safeReturnPath(value: unknown) {
  if (typeof value !== 'string') return '/theory'
  if (!value.startsWith('/') || value.startsWith('//')) return '/theory'
  if (value.startsWith('/login') || value.startsWith('/register') || value.startsWith('/auth/callback')) {
    return '/theory'
  }
  return value
}

export function rememberReturnPath(path: string) {
  try {
    sessionStorage.setItem(STORAGE_KEY, safeReturnPath(path))
  } catch {
    // ignore storage failures
  }
}

export function takeReturnPath(fallback?: unknown) {
  let stored: string | null = null
  try {
    stored = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    stored = null
  }
  return safeReturnPath(stored ?? fallback)
}
