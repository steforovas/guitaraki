import { useLocale } from '../../../i18n/locale'
import { InlineRename } from './InlineRename'

export function CreateHeader({
  projectTitle,
  saving,
  deleting,
  onRename,
}: {
  projectTitle: string | null
  saving: boolean
  deleting: boolean
  onRename: (next: string) => void
}) {
  const { t } = useLocale()

  return (
    <header className="mb-6 md:mb-8">
      <h1 className="font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
        <InlineRename
          value={projectTitle ?? t.createYourOwn}
          draftValue={projectTitle ?? ''}
          label={t.renameProject}
          disabled={saving || deleting}
          className="w-full cursor-text bg-transparent text-left font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl"
          inputClassName="w-full bg-transparent font-display text-3xl leading-none font-semibold tracking-tight text-ink outline-none sm:text-4xl"
          onCommit={onRename}
        />
      </h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink/65">{t.createHint}</p>
    </header>
  )
}
