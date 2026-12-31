import { useLocale } from '../../../i18n/locale'
import type { Handle, Phase, SessionTrack } from '../../../lib/createSession'
import { ActionButtons } from './ActionButtons'
import { TimelineHeader } from './TimelineHeader'
import { TrackLane } from './TrackLane'

export function CreateTimeline({
  phase,
  tracks,
  playingAll,
  mixLoop,
  historyLength,
  saving,
  deleting,
  loadingProject,
  projectId,
  mixTimeline,
  mixTime,
  playingTrackId,
  editingTrackId,
  editStart,
  editEnd,
  trackMenuId,
  addSlotTrackId,
  saveError,
  deleteError,
  onTogglePlayAll,
  onGoToStart,
  onToggleLoop,
  onRevert,
  onSave,
  onExport,
  onDeleteProject,
  onSeek,
  onTrim,
  onRename,
  onToggleTrackLoop,
  onCancelEdit,
  onConfirmEdit,
  onToggleMenu,
  onEdit,
  onDeleteTrack,
  onTogglePlay,
  onToggleMute,
  onVolume,
  onFillSlot,
  onEmptySlot,
  onRemoveSlot,
  onOpenAddSlot,
  onAddCopy,
  onAddEmpty,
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
  mixTimeline: number
  mixTime: number
  playingTrackId: string | null
  editingTrackId: string | null
  editStart: number
  editEnd: number
  trackMenuId: string | null
  addSlotTrackId: string | null
  saveError: string | null
  deleteError: string | null
  onTogglePlayAll: () => void
  onGoToStart: () => void
  onToggleLoop: () => void
  onRevert: () => void
  onSave: () => void
  onExport: () => void
  onDeleteProject: () => void
  onSeek: (time: number) => void
  onTrim: (handle: Handle, time: number) => void
  onRename: (trackId: string, next: string) => void
  onToggleTrackLoop: (trackId: string) => void
  onCancelEdit: () => void
  onConfirmEdit: () => void
  onToggleMenu: (trackId: string) => void
  onEdit: (track: SessionTrack) => void
  onDeleteTrack: (trackId: string) => void
  onTogglePlay: (track: SessionTrack) => void
  onToggleMute: (trackId: string) => void
  onVolume: (trackId: string, volume: number) => void
  onFillSlot: (trackId: string, index: number) => void
  onEmptySlot: (trackId: string, index: number) => void
  onRemoveSlot: (trackId: string, index: number) => void
  onOpenAddSlot: (trackId: string) => void
  onAddCopy: (trackId: string) => void
  onAddEmpty: (trackId: string) => void
}) {
  const { t } = useLocale()

  if (tracks.length === 0 && historyLength === 0) return null

  return (
    <section className="mt-6">
      <ActionButtons
        phase={phase}
        tracks={tracks}
        playingAll={playingAll}
        mixLoop={mixLoop}
        historyLength={historyLength}
        saving={saving}
        deleting={deleting}
        loadingProject={loadingProject}
        projectId={projectId}
        onTogglePlayAll={onTogglePlayAll}
        onGoToStart={onGoToStart}
        onToggleLoop={onToggleLoop}
        onRevert={onRevert}
        onSave={onSave}
        onExport={onExport}
        onDelete={onDeleteProject}
      />
      {saveError && (
        <p className="mt-2 text-sm text-clay" role="alert">
          {saveError}
        </p>
      )}
      {deleteError && (
        <p className="mt-2 text-sm text-clay" role="alert">
          {deleteError}
        </p>
      )}
      <div className="flex flex-col">
        <TimelineHeader
          timelineDuration={mixTimeline}
          playheadTime={mixTime}
          seekLabel={t.seekWaveform}
          playheadLabel={t.globalPlayhead}
          onSeek={onSeek}
        />
        <ul className="flex flex-col">
          {tracks.map((track, index) => (
            <li key={track.id}>
              <TrackLane
                track={track}
                index={index}
                phase={phase}
                mixTimeline={mixTimeline}
                mixTime={mixTime}
                playingTrackId={playingTrackId}
                editingTrackId={editingTrackId}
                editStart={editStart}
                editEnd={editEnd}
                trackMenuId={trackMenuId}
                addSlotTrackId={addSlotTrackId}
                saving={saving}
                deleting={deleting}
                onSeek={onSeek}
                onTrim={onTrim}
                onRename={(next) => onRename(track.id, next)}
                onToggleLoop={() => onToggleTrackLoop(track.id)}
                onCancelEdit={onCancelEdit}
                onConfirmEdit={onConfirmEdit}
                onToggleMenu={() => onToggleMenu(track.id)}
                onEdit={() => onEdit(track)}
                onDelete={() => onDeleteTrack(track.id)}
                onTogglePlay={() => onTogglePlay(track)}
                onToggleMute={() => onToggleMute(track.id)}
                onVolume={(volume) => onVolume(track.id, volume)}
                onFillSlot={(slotIndex) => onFillSlot(track.id, slotIndex)}
                onEmptySlot={(slotIndex) => onEmptySlot(track.id, slotIndex)}
                onRemoveSlot={(slotIndex) => onRemoveSlot(track.id, slotIndex)}
                onOpenAddSlot={() => onOpenAddSlot(track.id)}
                onAddCopy={() => onAddCopy(track.id)}
                onAddEmpty={() => onAddEmpty(track.id)}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
