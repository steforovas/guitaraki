import { useLocale } from '../../../i18n/locale'
import { CheckIcon, ChevronDownIcon, CloseIcon } from '../../icons'

export function ProjectNotes({
  notesReady,
  notesOpen,
  notesEditing,
  notesDraft,
  projectNotes,
  saving,
  deleting,
  onToggle,
  onDraftChange,
  onStartEdit,
  onCancel,
  onSave,
}: {
  notesReady: boolean
  notesOpen: boolean
  notesEditing: boolean
  notesDraft: string
  projectNotes: string
  saving: boolean
  deleting: boolean
  onToggle: () => void
  onDraftChange: (value: string) => void
  onStartEdit: () => void
  onCancel: () => void
  onSave: () => void
}) {
  const { t } = useLocale()

  if (!notesReady) return null

  return (
    <section className="mt-6 rounded-lg border border-line/70 bg-paper">
      <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={notesOpen}
          className="flex min-w-0 flex-1 items-center justify-between gap-3 py-1 text-left text-ink"
        >
          <span className="font-display text-lg leading-tight font-semibold">{t.projectNotes}</span>
          <span className={`text-ink/50 transition-transform ${notesOpen ? 'rotate-180' : ''}`}>
            <ChevronDownIcon />
          </span>
        </button>
        {notesOpen && notesEditing && (
          <div className="flex animate-pop items-center gap-1.5">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving || deleting}
              aria-label={t.cancelNotes}
              className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30 disabled:opacity-40"
            >
              <CloseIcon />
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={saving || deleting}
              aria-label={t.saveNotes}
              className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay disabled:opacity-40"
            >
              <CheckIcon />
            </button>
          </div>
        )}
      </div>
      {notesOpen && (
        <div className="border-t border-line/70 px-3 pb-3 sm:px-4 sm:pb-4">
          <textarea
            value={notesEditing ? notesDraft : projectNotes}
            readOnly={!notesEditing}
            placeholder={t.notesPlaceholder}
            onClick={() => {
              if (notesEditing) return
              onStartEdit()
            }}
            onFocus={() => {
              if (notesEditing) return
              onStartEdit()
            }}
            onChange={(event) => onDraftChange(event.target.value)}
            className="mt-3 min-h-56 w-full resize-y rounded-md border border-line/70 bg-sand px-3 py-3 text-[15px] leading-relaxed text-ink outline-none placeholder:text-ink/40 focus:border-ink/30"
          />
        </div>
      )}
    </section>
  )
}
