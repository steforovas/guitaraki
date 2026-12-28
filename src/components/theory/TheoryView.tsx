import { Link, Navigate, useParams } from 'react-router'
import { subjects } from '../../data/subjects'
import { pick } from '../../i18n/messages'
import { useLocale } from '../../i18n/locale'
import { BackIcon } from '../icons'

const subjectRedirects: Record<string, string> = {
  'major-minor-scales': '/theory/scales',
  pentatonic: '/theory/scales/pentatonic',
  'right-hand': '/theory/body-posture/right-hand',
  'left-hand': '/theory/body-posture/left-hand',
}

export function TheoryView() {
  const { locale, t } = useLocale()
  const { subjectId, topicId } = useParams()
  const redirectTo = subjectId ? subjectRedirects[subjectId] : undefined
  const requested = subjectId ? subjects.find((subject) => subject.id === subjectId) : undefined
  const topic = topicId ? requested?.topics?.find((item) => item.id === topicId) : undefined

  if (redirectTo) return <Navigate to={redirectTo} replace />
  if (subjectId && !requested) return <Navigate to="/theory" replace />
  if (topicId && !topic) return <Navigate to={requested ? `/theory/${requested.id}` : '/theory'} replace />

  const selected = requested ?? subjects[0]
  const mobileOpen = Boolean(subjectId)
  const topics = selected?.topics ?? []
  const articleTitle = topic ?? selected
  const backTo = topicId && selected ? `/theory/${selected.id}` : '/theory'
  const backLabel = topicId && selected ? pick(locale, selected.title) : t.subjects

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
              to={backTo}
              className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/70 transition-colors hover:text-ink md:hidden"
            >
              <BackIcon />
              {backLabel}
            </Link>
          )}
          {selected && articleTitle && (
            <div key={`${selected.id}-${topic?.id ?? 'subject'}-${locale}`} className="animate-fade-in">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                {pick(locale, articleTitle.title)}
              </h2>
              {topics.length > 0 && (
                <nav aria-label={pick(locale, selected.title)} className="mt-5">
                  <ul className="flex flex-col gap-1">
                    {topics.map((item) => {
                      const active = item.id === topic?.id
                      return (
                        <li key={item.id}>
                          <Link
                            to={`/theory/${selected.id}/${item.id}`}
                            className={`block w-full rounded-md px-3 py-3 text-left transition-colors ${
                              active
                                ? 'bg-ink text-paper'
                                : 'bg-sand text-ink hover:bg-line/70'
                            }`}
                          >
                            <span className="font-display text-lg leading-tight font-semibold">
                              {pick(locale, item.title)}
                            </span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </nav>
              )}
              {(!topics.length || topic) && <p className="mt-4 text-[15px] text-ink/45">{t.soon}</p>}
            </div>
          )}
        </article>
      </div>
    </div>
  )
}
