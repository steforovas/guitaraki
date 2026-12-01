import type { ReactNode } from 'react'
import { useLocale } from '../i18n/locale'
import type { Locale } from '../i18n/messages'

export type Mode = 'theory' | 'practice'

type AppShellProps = {
  mode: Mode
  onModeChange: (mode: Mode) => void
  children: ReactNode
}

export function AppShell({ mode, onModeChange, children }: AppShellProps) {
  const { locale, setLocale, t } = useLocale()

  return (
    <div className="min-h-svh pb-24 md:pb-0">
      <header className="relative border-b border-line/80 bg-sand/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:py-5">
          <div className="min-w-0">
            <p className="font-display text-xl leading-none font-semibold tracking-tight text-ink">guitaraki</p>
            <p className="mt-1 text-xs tracking-wide text-ink/55">{t.tagline}</p>
          </div>
          <MainSwitch mode={mode} onModeChange={onModeChange} className="hidden md:inline-flex" />
        </div>
        <div className="absolute top-1/2 right-5 z-10 -translate-y-1/2">
          <LanguageSwitch locale={locale} onLocaleChange={setLocale} label={t.language} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">{children}</main>

      <nav
        aria-label={t.mainNav}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line/80 bg-sand/95 px-5 py-3 backdrop-blur-sm md:hidden"
      >
        <MainSwitch mode={mode} onModeChange={onModeChange} className="mx-auto w-full max-w-sm" />
      </nav>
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
    <div
      role="group"
      aria-label={label}
      className="flex shrink-0 items-center gap-0.5 rounded-full bg-paper p-0.5 text-[11px] tracking-wide ring-1 ring-line"
    >
      <button
        type="button"
        onClick={() => onLocaleChange('en')}
        aria-pressed={locale === 'en'}
        className={`rounded-full px-2 py-1 transition-colors ${
          locale === 'en' ? 'bg-ink text-paper' : 'text-ink/55 hover:text-ink'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => onLocaleChange('el')}
        aria-pressed={locale === 'el'}
        className={`rounded-full px-2 py-1 transition-colors ${
          locale === 'el' ? 'bg-ink text-paper' : 'text-ink/55 hover:text-ink'
        }`}
      >
        ΕΛ
      </button>
    </div>
  )
}

function MainSwitch({
  mode,
  onModeChange,
  className,
}: {
  mode: Mode
  onModeChange: (mode: Mode) => void
  className?: string
}) {
  const { t } = useLocale()

  return (
    <div className={`relative grid grid-cols-2 rounded-full bg-paper p-1 ring-1 ring-line ${className ?? ''}`}>
      <span
        aria-hidden="true"
        className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-ink transition-transform duration-200 ease-out ${
          mode === 'practice' ? 'translate-x-[calc(100%+4px)]' : 'translate-x-0'
        }`}
      />
      <button
        type="button"
        onClick={() => onModeChange('theory')}
        className={`relative z-10 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
          mode === 'theory' ? 'text-paper' : 'text-ink/65 hover:text-ink'
        }`}
      >
        {t.theory}
      </button>
      <button
        type="button"
        onClick={() => onModeChange('practice')}
        className={`relative z-10 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
          mode === 'practice' ? 'text-paper' : 'text-ink/65 hover:text-ink'
        }`}
      >
        {t.practice}
      </button>
    </div>
  )
}
