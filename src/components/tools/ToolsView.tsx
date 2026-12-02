import { useLocale } from '../../i18n/locale'
import { Metronome } from '../Metronome'

export function ToolsView() {
  const { t } = useLocale()

  return (
    <div>
      <header className="mb-6">
        <h1 className="font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
          {t.metronome}
        </h1>
      </header>
      <Metronome />
    </div>
  )
}
