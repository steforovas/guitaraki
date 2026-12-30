import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { useLocale } from '../i18n/locale'
import type { Locale } from '../i18n/messages'

export type Mode = 'theory' | 'practice' | 'tools' | null

type AppShellProps = {
  mode: Mode
  children: ReactNode
}

export function AppShell({ mode, children }: AppShellProps) {
  const { locale, setLocale, t } = useLocale()

  return (
    <div className="min-h-svh pb-24 md:pb-0">
      <header className="relative border-b border-line/70 bg-sand/70 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:py-5 md:pr-36 min-[84rem]:pr-5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-display text-xl leading-none font-semibold tracking-tight text-ink"
          >
            <img src="/guitaraki.ico" alt="" width={24} height={24} className="size-6 shrink-0" />
            guitaraki
          </Link>
          <MainSwitch mode={mode} className="hidden md:inline-flex" />
        </div>
        <div className="absolute top-1/2 right-5 z-10 flex -translate-y-1/2 items-center gap-3">
          <AuthControl />
          <LanguageSwitch locale={locale} onLocaleChange={setLocale} label={t.language} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">{children}</main>

      <nav
        aria-label={t.mainNav}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line/70 bg-sand/90 px-5 py-3 backdrop-blur-sm md:hidden"
      >
        <MainSwitch mode={mode} className="mx-auto w-full max-w-sm" />
      </nav>
    </div>
  )
}

function AuthControl() {
  const { t } = useLocale()
  const { user, profile, loading, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function onPointerDown(event: PointerEvent) {
      if (menuRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (loading) return <span className="inline-block size-8" aria-hidden="true" />

  if (!user) {
    return (
      <Link
        to="/login"
        className="text-[11px] tracking-wide text-ink/45 transition-colors duration-200 hover:text-ink/75"
      >
        {t.login}
      </Link>
    )
  }

  const email = profile?.email ?? user.email ?? ''
  const initial = email.trim().charAt(0).toUpperCase() || '?'

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-label={t.profile}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="grid size-8 place-items-center rounded-full border border-line bg-paper text-[12px] font-medium text-ink transition-colors hover:border-ink/25"
      >
        {initial}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-[calc(100%+0.5rem)] right-0 z-30 min-w-44 rounded-lg border border-line/70 bg-paper py-1 shadow-sm"
        >
          <p className="truncate px-3 py-2 text-[11px] tracking-wide text-ink/55" title={email}>
            {email}
          </p>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              void signOut()
            }}
            className="block w-full px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-sand"
          >
            {t.logout}
          </button>
        </div>
      )}
    </div>
  )
}

function LanguageSwitch({
  locale,
  onLocaleChange,
  label,
}: {
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="relative grid grid-cols-2 text-[11px] tracking-wide">
      <span
        aria-hidden="true"
        className={`absolute bottom-0 left-0 h-0.5 w-1/2 bg-ink transition-transform duration-200 ease-out ${
          locale === 'el' ? 'translate-x-full' : 'translate-x-0'
        }`}
      />
      <button
        type="button"
        onClick={() => onLocaleChange('en')}
        aria-pressed={locale === 'en'}
        className={`px-2 py-1 transition-colors duration-200 ${
          locale === 'en' ? 'text-ink' : 'text-ink/45 hover:text-ink/75'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => onLocaleChange('el')}
        aria-pressed={locale === 'el'}
        className={`px-2 py-1 transition-colors duration-200 ${
          locale === 'el' ? 'text-ink' : 'text-ink/45 hover:text-ink/75'
        }`}
      >
        ΕΛ
      </button>
    </div>
  )
}

function MainSwitch({ mode, className }: { mode: Mode; className?: string }) {
  const { t } = useLocale()

  return (
    <div className={`relative grid grid-cols-3 ${className ?? ''}`}>
      {mode && (
        <span
          aria-hidden="true"
          className={`absolute bottom-0 left-0 h-0.5 w-1/3 bg-ink transition-transform duration-200 ease-out ${
            mode === 'practice' ? 'translate-x-full' : mode === 'tools' ? 'translate-x-[200%]' : 'translate-x-0'
          }`}
        />
      )}
      <Link
        to="/theory"
        aria-current={mode === 'theory' ? 'page' : undefined}
        className={`inline-block px-3 py-2 text-center text-base font-medium transition-colors duration-200 ${
          mode === 'theory' ? 'text-ink' : 'text-ink/45 hover:text-ink/75'
        }`}
      >
        {t.theory}
      </Link>
      <Link
        to="/practice"
        aria-current={mode === 'practice' ? 'page' : undefined}
        className={`inline-block px-3 py-2 text-center text-base font-medium transition-colors duration-200 ${
          mode === 'practice' ? 'text-ink' : 'text-ink/45 hover:text-ink/75'
        }`}
      >
        {t.practice}
      </Link>
      <Link
        to="/tools"
        aria-current={mode === 'tools' ? 'page' : undefined}
        className={`inline-block px-3 py-2 text-center text-base font-medium transition-colors duration-200 ${
          mode === 'tools' ? 'text-ink' : 'text-ink/45 hover:text-ink/75'
        }`}
      >
        {t.tools}
      </Link>
    </div>
  )
}
