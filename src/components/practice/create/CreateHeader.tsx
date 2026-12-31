import { useLocale } from '../../../i18n/locale'
import { ProjectMenu } from '../ProjectMenu'
import { InlineRename } from './InlineRename'

export function CreateHeader({
  projectTitle,
  saving,
  deleting,
  exportDisabled,
  onRename,
  onExport,
  onDelete,
}: {
  projectTitle: string | null
  saving: boolean
  deleting: boolean
  exportDisabled: boolean
  onRename: (next: string) => void
  onExport: () => void
  onDelete: () => void
}) {
  const { t } = useLocale()

  return (
    <header className="mb-6 md:mb-8">
      <div className="flex items-center gap-3">
        <h1 className="min-w-0 flex-1 font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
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
        <ProjectMenu
          label={t.projectMenu}
          exportLabel={t.exportMix}
          deleteLabel={t.deleteProject}
          disabled={saving || deleting}
          exportDisabled={exportDisabled}
          onExport={onExport}
          onDelete={onDelete}
        />
      </div>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink/65">{t.createHint}</p>
    </header>
  )
}
