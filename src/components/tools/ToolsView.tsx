import { useLocale } from '../../i18n/locale'
import { Metronome } from '../Metronome'
import { Tuner } from '../Tuner'

export function ToolsView() {
  const { t } = useLocale()

  return (
    <div>
      <header className="mb-6">
        <h1 className="font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
          {t.tools}
        </h1>
      </header>

      <section className="mb-8">
        <h2 className="mb-3 text-xs font-medium tracking-[0.18em] text-clay uppercase">{t.metronome}</h2>
        <Metronome />
      </section>

      <section>
        <h2 className="mb-3 text-xs font-medium tracking-[0.18em] text-clay uppercase">{t.tuner}</h2>
        <Tuner />
      </section>
    </div>
  )
}
