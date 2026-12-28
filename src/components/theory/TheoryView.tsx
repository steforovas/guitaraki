import { Link, Navigate, useParams } from 'react-router'
import { subjects } from '../../data/subjects'
import { pick } from '../../i18n/messages'
import { useLocale } from '../../i18n/locale'
import { BackIcon } from '../icons'

export function TheoryView() {
  const { locale, t } = useLocale()
  const { subjectId } = useParams()
  const requested = subjectId ? subjects.find((subject) => subject.id === subjectId) : undefined

  if (subjectId && !requested) return <Navigate to="/theory" replace />

  const selected = requested ?? subjects[0]
  const mobileOpen = Boolean(subjectId)

  return (
    <div className="animate-fade-in">
      <header className="mb-6 md:mb-8">
        <h1 className="font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
          {t.subjects}
        </h1>
      </header>

      <div className="relative md:grid md:grid-cols-[240px_minmax(0,1fr)] md:gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className={mobileOpen ? 'hidden md:block' : 'block'}>
          <nav aria-label={t.subjectsNav}>
            <ul className="flex flex-col gap-1">
              {subjects.map((subject) => {
                const active = subject.id === selected?.id
                return (
                  <li key={subject.id}>
                    <Link
                      to={`/theory/${subject.id}`}
                      className={`block w-full rounded-md px-3 py-3 text-left transition-colors ${
                        active
                          ? 'bg-ink text-paper'
                          : 'bg-paper text-ink hover:bg-line/70 md:bg-transparent md:hover:bg-paper'
                      }`}
                    >
                      <span className="font-display text-lg leading-tight font-semibold">
                        {pick(locale, subject.title)}
                      </span>
                    </Link>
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
            <Link
              to="/theory"
              className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/70 transition-colors hover:text-ink md:hidden"
            >
              <BackIcon />
              {t.subjects}
            </Link>
          )}
          {selected && (
            <div key={`${selected.id}-${locale}`} className="animate-fade-in">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                {pick(locale, selected.title)}
              </h2>
              <p className="mt-4 text-[15px] text-ink/45">{t.soon}</p>
            </div>
          )}
        </article>
      </div>
    </div>
  )
}
