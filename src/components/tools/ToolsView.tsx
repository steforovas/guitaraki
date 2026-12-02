import { useLocale } from '../../i18n/locale'
import { Metronome } from '../Metronome'

export function ToolsView() {
  const { t } = useLocale()

  return (
    <div>
      <header className="mb-6">
        <p className="text-xs font-medium tracking-[0.18em] text-clay uppercase">{t.tools}</p>
        <h1 className="font-display mt-2 text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
          {t.metronome}
        </h1>
      </header>
      <Metronome />
    </div>
  )
}
