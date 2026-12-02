import type { ReactNode } from 'react'
import { useLocale } from '../i18n/locale'
import type { Locale } from '../i18n/messages'
import { ToolsIcon } from './icons'

export type Mode = 'theory' | 'practice' | 'tools'

type AppShellProps = {
  mode: Mode
  onModeChange: (mode: Mode) => void
  children: ReactNode
}

export function AppShell({ mode, onModeChange, children }: AppShellProps) {
  const { locale, setLocale, t } = useLocale()

  return (
    <div className="min-h-svh pb-24 md:pb-0">
      <header className="relative border-b border-line/70 bg-sand/70 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:py-5 md:pr-28 min-[84rem]:pr-5">
          <p className="font-display text-xl leading-none font-semibold tracking-tight text-ink">guitaraki</p>
          <MainSwitch mode={mode} onModeChange={onModeChange} className="hidden md:inline-flex" />
        </div>
        <div className="absolute top-1/2 right-5 z-10 -translate-y-1/2">
          <LanguageSwitch locale={locale} onLocaleChange={setLocale} label={t.language} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">{children}</main>

      <nav
        aria-label={t.mainNav}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line/70 bg-sand/90 px-5 py-3 backdrop-blur-sm md:hidden"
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
    <div className={`relative grid grid-cols-2 ${className ?? ''}`}>
      <span
        aria-hidden="true"
        className={`absolute bottom-0 left-0 h-0.5 w-1/2 bg-ink transition-transform duration-200 ease-out ${
          mode === 'tools' ? 'opacity-0' : mode === 'practice' ? 'translate-x-full' : 'translate-x-0'
        }`}
      />
      <button
        type="button"
        onClick={() => onModeChange('theory')}
        className={`px-3 py-2 text-base font-medium transition-colors duration-200 ${
          mode === 'theory' ? 'text-ink' : 'text-ink/45 hover:text-ink/75'
        }`}
      >
        {t.theory}
      </button>
      <div className="relative w-fit">
        <button
          type="button"
          onClick={() => onModeChange('practice')}
          className={`px-3 py-2 text-base font-medium transition-colors duration-200 ${
            mode === 'practice' ? 'text-ink' : 'text-ink/45 hover:text-ink/75'
          }`}
        >
          {t.practice}
        </button>
        <button
          type="button"
          aria-label={t.tools}
          aria-pressed={mode === 'tools'}
          onClick={() => onModeChange('tools')}
          className={`absolute top-1/2 left-full -translate-y-1/2 p-1 transition-colors ${
            mode === 'tools' ? 'text-ink' : 'text-ink/45 hover:text-ink'
          }`}
        >
          <ToolsIcon />
        </button>
      </div>
    </div>
  )
}
