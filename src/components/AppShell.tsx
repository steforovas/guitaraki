import type { ReactNode } from 'react'

export type Mode = 'theory' | 'practice'

type AppShellProps = {
  mode: Mode
  onModeChange: (mode: Mode) => void
  children: ReactNode
}

export function AppShell({ mode, onModeChange, children }: AppShellProps) {
  return (
    <div className="min-h-svh pb-24 md:pb-0">
      <header className="border-b border-line/80 bg-sand/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:py-5">
          <div className="min-w-0">
            <p className="font-display text-xl leading-none font-semibold tracking-tight text-ink">guitaraki</p>
            <p className="mt-1 text-xs tracking-wide text-ink/55">a simple way to learn music</p>
          </div>
          <ModeSwitch mode={mode} onModeChange={onModeChange} className="hidden md:inline-flex" />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">{children}</main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line/80 bg-sand/95 px-5 py-3 backdrop-blur-sm md:hidden"
      >
        <ModeSwitch mode={mode} onModeChange={onModeChange} className="mx-auto w-full max-w-sm" />
      </nav>
    </div>
  )
}

function ModeSwitch({
  mode,
  onModeChange,
  className,
}: {
  mode: Mode
  onModeChange: (mode: Mode) => void
  className?: string
}) {
  return (
    <div className={`relative grid grid-cols-2 rounded-full bg-paper p-1 ring-1 ring-line ${className ?? ''}`}>
      <span
        aria-hidden="true"
        className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-ink transition-transform duration-200 ease-out ${
          mode === 'practice' ? 'translate-x-[calc(100%+4px)]' : 'translate-x-0'
        } left-1`}
      />
      <button
        type="button"
        onClick={() => onModeChange('theory')}
        className={`relative z-10 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
          mode === 'theory' ? 'text-paper' : 'text-ink/65 hover:text-ink'
        }`}
      >
        Theory
      </button>
      <button
        type="button"
        onClick={() => onModeChange('practice')}
        className={`relative z-10 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
          mode === 'practice' ? 'text-paper' : 'text-ink/65 hover:text-ink'
        }`}
      >
        Practice
      </button>
    </div>
  )
}
