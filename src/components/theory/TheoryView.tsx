import { useState } from 'react'
import { subjects } from '../../data/subjects'
import { pick } from '../../i18n/messages'
import { useLocale } from '../../i18n/locale'
import { BackIcon } from '../icons'

export function TheoryView() {
  const { locale, t } = useLocale()
  const [selectedId, setSelectedId] = useState(subjects[0]?.id ?? null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const selected = subjects.find((subject) => subject.id === selectedId) ?? subjects[0]

  function selectSubject(id: string) {
    setSelectedId(id)
    setMobileOpen(true)
  }

  return (
    <div className="animate-fade-in">
      <header className="mb-6 md:mb-8">
        <p className="text-xs font-medium tracking-[0.18em] text-clay uppercase">{t.theoryEyebrow}</p>
        <h1 className="font-display mt-2 text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
          {t.subjects}
        </h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink/70">{t.theoryIntro}</p>
      </header>

      <div className="relative md:grid md:grid-cols-[240px_minmax(0,1fr)] md:gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className={mobileOpen ? 'hidden md:block' : 'block'}>
          <nav aria-label={t.subjectsNav}>
            <ul className="flex flex-col gap-1">
              {subjects.map((subject) => {
                const active = subject.id === selected?.id
                return (
                  <li key={subject.id}>
                    <button
                      type="button"
                      onClick={() => selectSubject(subject.id)}
                      className={`w-full rounded-md px-3 py-3 text-left transition-colors ${
                        active
                          ? 'bg-ink text-paper'
                          : 'bg-paper text-ink hover:bg-line/70 md:bg-transparent md:hover:bg-paper'
                      }`}
                    >
                      <span className="font-display text-lg leading-tight font-semibold">
                        {pick(locale, subject.title)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        </aside>

        <article
          className={`rounded-md border border-line bg-paper p-5 sm:p-7 ${
            mobileOpen ? 'animate-fade-in' : 'hidden md:block'
          }`}
        >
          {mobileOpen && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/70 transition-colors hover:text-ink md:hidden"
            >
              <BackIcon />
              {t.subjects}
            </button>
          )}
          {selected && (
            <div key={`${selected.id}-${locale}`} className="animate-fade-in">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                {pick(locale, selected.title)}
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-ink/75 whitespace-pre-line">
                {pick(locale, selected.body)}
              </p>
            </div>
          )}
        </article>
      </div>
    </div>
  )
}
