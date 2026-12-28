import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isAuthConfigured, supabase } from '../lib/supabase'

export type Profile = {
  id: string
  email: string
  createdAt: string
  isAdmin: boolean
}

export type AuthErrorCode =
  | 'unavailable'
  | 'invalidCredentials'
  | 'emailTaken'
  | 'weakPassword'
  | 'invalidEmail'
  | 'unconfirmed'
  | 'generic'

type AuthResult = { ok: true } | { ok: false; error: AuthErrorCode }
type SignUpResult = { ok: true; pendingConfirmation: boolean } | { ok: false; error: AuthErrorCode }

type AuthContextValue = {
  session: Session | null
  user: User | null
  profile: Profile | null
  loading: boolean
  configured: boolean
  signUp: (email: string, password: string) => Promise<SignUpResult>
  signIn: (email: string, password: string) => Promise<AuthResult>
  resendConfirmation: (email: string) => Promise<AuthResult>
  signOut: () => Promise<void>
}

function authCallbackUrl() {
  return `${window.location.origin}/auth/callback`
}

function isConfirmed(user: User | null | undefined) {
  return Boolean(user?.email_confirmed_at)
}

const AuthContext = createContext<AuthContextValue | null>(null)

type ProfileRow = {
  id: string
  email: string
  created_at: string
  is_admin: boolean
}

function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    email: row.email,
    createdAt: row.created_at,
    isAdmin: row.is_admin,
  }
}

function mapAuthError(message: string): AuthErrorCode {
  const text = message.toLowerCase()
  if (text.includes('invalid login') || text.includes('invalid credentials')) return 'invalidCredentials'
  if (text.includes('already registered') || text.includes('already been registered')) return 'emailTaken'
  if (text.includes('password') && (text.includes('least') || text.includes('short') || text.includes('weak'))) {
    return 'weakPassword'
  }
  if (text.includes('invalid email') || text.includes('unable to validate email')) return 'invalidEmail'
  if (text.includes('email not confirmed') || text.includes('not confirmed')) return 'unconfirmed'
  return 'generic'
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, created_at, is_admin')
    .eq('id', userId)
    .maybeSingle()

  if (error || !data) return null
  return mapProfile(data as ProfileRow)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(isAuthConfigured)

  useEffect(() => {
    if (!supabase) return

    let cancelled = false

    void supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled) return
      const nextSession = data.session
      if (nextSession?.user && !isConfirmed(nextSession.user) && supabase) {
        await supabase.auth.signOut()
        if (cancelled) return
        setSession(null)
        setProfile(null)
        setLoading(false)
        return
      }
      setSession(nextSession)
      if (!nextSession?.user) {
        setProfile(null)
        setLoading(false)
        return
      }
      const nextProfile = await fetchProfile(nextSession.user.id)
      if (cancelled) return
      setProfile(nextProfile)
      setLoading(false)
    })

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession?.user && !isConfirmed(nextSession.user) && supabase) {
        void supabase.auth.signOut()
        setSession(null)
        setProfile(null)
        setLoading(false)
        return
      }
      setSession(nextSession)
      if (!nextSession?.user) {
        setProfile(null)
        setLoading(false)
        return
      }
      void fetchProfile(nextSession.user.id).then((nextProfile) => {
        if (cancelled) return
        setProfile(nextProfile)
      })
      setLoading(false)
    })

    return () => {
      cancelled = true
      data.subscription.unsubscribe()
    }
  }, [])

  async function signUp(email: string, password: string): Promise<SignUpResult> {
    if (!supabase) return { ok: false, error: 'unavailable' }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: authCallbackUrl() },
    })
    if (error) return { ok: false, error: mapAuthError(error.message) }
    if (!data.session || !isConfirmed(data.user)) {
      if (data.session) await supabase.auth.signOut()
      return { ok: true, pendingConfirmation: true }
    }
    return { ok: true, pendingConfirmation: false }
  }

  async function signIn(email: string, password: string): Promise<AuthResult> {
    if (!supabase) return { ok: false, error: 'unavailable' }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { ok: false, error: mapAuthError(error.message) }
    if (!isConfirmed(data.user)) {
      await supabase.auth.signOut()
      return { ok: false, error: 'unconfirmed' }
    }
    return { ok: true }
  }

  async function resendConfirmation(email: string): Promise<AuthResult> {
    if (!supabase) return { ok: false, error: 'unavailable' }

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: authCallbackUrl() },
    })
    if (error) return { ok: false, error: mapAuthError(error.message) }
    return { ok: true }
  }

  async function signOut() {
    if (!supabase) return
    await supabase.auth.signOut()
    setProfile(null)
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        configured: isAuthConfigured,
        signUp,
        signIn,
        resendConfirmation,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}
