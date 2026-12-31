import { useLocale } from '../../../i18n/locale'
import type { Phase, SessionTrack } from '../../../lib/createSession'
import { LoopIcon, PauseIcon, PlayIcon, RevertIcon, SkipStartIcon } from '../../icons'
import { ProjectMenu } from '../ProjectMenu'

export function ActionButtons({
  phase,
  tracks,
  playingAll,
  mixLoop,
  historyLength,
  saving,
  deleting,
  loadingProject,
  projectId,
  onTogglePlayAll,
  onGoToStart,
  onToggleLoop,
  onRevert,
  onSave,
  onExport,
  onDelete,
}: {
  phase: Phase
  tracks: SessionTrack[]
  playingAll: boolean
  mixLoop: boolean
  historyLength: number
  saving: boolean
  deleting: boolean
  loadingProject: boolean
  projectId: string | null
  onTogglePlayAll: () => void
  onGoToStart: () => void
  onToggleLoop: () => void
  onRevert: () => void
  onSave: () => void
  onExport: () => void
  onDelete: () => void
}) {
  const { t } = useLocale()
  const busy = phase === 'recording' || phase === 'decoding'

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onTogglePlayAll}
        disabled={saving || tracks.length === 0}
        aria-label={playingAll ? t.pauseAll : t.playAll}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay disabled:opacity-40"
      >
        {playingAll ? <PauseIcon /> : <PlayIcon />}
      </button>
      <button
        type="button"
        onClick={onGoToStart}
        disabled={saving || tracks.length === 0}
        aria-label={t.goToStart}
        className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30 disabled:opacity-40"
      >
        <SkipStartIcon />
      </button>
      <button
        type="button"
        onClick={onToggleLoop}
        disabled={saving || tracks.length === 0 || busy}
        aria-pressed={mixLoop}
        aria-label={t.loop}
        className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors ${
          mixLoop ? 'bg-ink text-paper' : 'border border-line bg-sand text-ink hover:border-ink/30'
        } disabled:opacity-40`}
      >
        <LoopIcon />
      </button>
      <button
        type="button"
        onClick={onRevert}
        disabled={historyLength === 0 || saving || deleting || busy}
        className="ml-1 inline-flex items-center gap-2 rounded-full border border-line bg-sand px-3 py-1.5 text-sm text-ink transition-colors hover:border-ink/30 disabled:opacity-40"
      >
        <RevertIcon />
        {t.revert}
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={saving || deleting || loadingProject || busy || tracks.length === 0}
        className="ml-1 inline-flex items-center gap-2 rounded-full border border-line bg-sand px-3 py-1.5 text-sm text-ink transition-colors hover:border-ink/30 disabled:opacity-40"
      >
        {saving && <span className="size-3.5 animate-spin rounded-full border-2 border-line border-t-ink" aria-hidden="true" />}
        {saving ? t.savingProject : t.saveProject}
      </button>
      <ProjectMenu
        label={t.projectMenu}
        exportLabel={t.exportMix}
        deleteLabel={t.deleteProject}
        disabled={saving || deleting}
        exportDisabled={tracks.every((track) => track.muted)}
        onExport={onExport}
        onDelete={projectId ? onDelete : undefined}
      />
    </div>
  )
}
