import { useLocale } from '../../../i18n/locale'
import { liveLoopVisual, trackDisplayName, type Handle, type Phase, type SessionTrack } from '../../../lib/createSession'
import { peaksWithoutRepeats } from '../../../lib/waveform'
import { TrackAddFrame, TrackSlotFrames } from './TrackSlotFrames'
import { TrackControls } from './TrackControls'
import { TrackWaveform } from './TrackWaveform'

export function TrackLane({
  track,
  index,
  phase,
  mixTimeline,
  mixTime,
  playingTrackId,
  editingTrackId,
  editStart,
  editEnd,
  trackMenuId,
  addSlotTrackId,
  saving,
  deleting,
  onSeek,
  onTrim,
  onRename,
  onToggleLoop,
  onCancelEdit,
  onConfirmEdit,
  onToggleMenu,
  onEdit,
  onDelete,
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
  track: SessionTrack
  index: number
  phase: Phase
  mixTimeline: number
  mixTime: number
  playingTrackId: string | null
  editingTrackId: string | null
  editStart: number
  editEnd: number
  trackMenuId: string | null
  addSlotTrackId: string | null
  saving: boolean
  deleting: boolean
  onSeek: (time: number) => void
  onTrim: (handle: Handle, time: number) => void
  onRename: (next: string) => void
  onToggleLoop: () => void
  onCancelEdit: () => void
  onConfirmEdit: () => void
  onToggleMenu: () => void
  onEdit: () => void
  onDelete: () => void
  onTogglePlay: () => void
  onToggleMute: () => void
  onVolume: (volume: number) => void
  onFillSlot: (index: number) => void
  onEmptySlot: (index: number) => void
  onRemoveSlot: (index: number) => void
  onOpenAddSlot: () => void
  onAddCopy: () => void
  onAddEmpty: () => void
}) {
  const { t } = useLocale()
  const label = trackDisplayName(track, index, t.trackLabel)
  const active = playingTrackId === track.id
  const editing = editingTrackId === track.id
  const timelineDuration = mixTimeline
  const liveLoop = phase === 'recording' && track.looped && !editing
  const liveVisual = liveLoop ? liveLoopVisual(track, timelineDuration) : null
  const shownDuration = editing ? track.sourceDuration : (liveVisual?.duration ?? track.duration)
  const shownSlots = liveVisual?.slots ?? track.slots
  const shownLoopDuration = liveVisual?.loopDuration ?? track.duration / track.slots.length
  const shownPeaks = editing
    ? track.sourcePeaks
    : peaksWithoutRepeats(liveVisual?.peaks ?? track.peaks, shownLoopDuration, shownDuration)
  const editTimelineDuration = !editing
    ? timelineDuration
    : track.slots.length > 1
      ? Math.max(timelineDuration, track.sourceDuration)
      : track.sourceDuration

  return (
    <article className="flex items-stretch gap-3 pr-3 sm:gap-4 sm:pr-4">
      <TrackControls
        track={track}
        label={label}
        active={active}
        editing={editing}
        menuOpen={trackMenuId === track.id}
        phase={phase}
        saving={saving}
        deleting={deleting}
        onRename={onRename}
        onToggleLoop={onToggleLoop}
        onCancelEdit={onCancelEdit}
        onConfirmEdit={onConfirmEdit}
        onToggleMenu={onToggleMenu}
        onEdit={onEdit}
        onDelete={onDelete}
        onTogglePlay={onTogglePlay}
        onToggleMute={onToggleMute}
        onVolume={onVolume}
      />
      <div className={`relative min-w-0 flex-1 self-stretch ${editing ? 'min-h-28 overflow-visible' : 'min-h-16'}`}>
        <TrackWaveform
          peaks={shownPeaks}
          duration={shownDuration}
          timelineDuration={editTimelineDuration}
          playheadTime={editing ? 0 : mixTime}
          hidePlayhead={!editing && shownSlots.length > 1}
          seekLabel={t.seekWaveform}
          editing={editing}
          trimStart={editStart}
          trimEnd={editEnd}
          startLabel={t.startHandle}
          endLabel={t.endHandle}
          onSeek={onSeek}
          onTrim={onTrim}
        />
        {!editing && (
          <TrackSlotFrames
            trackId={track.id}
            slots={shownSlots}
            shownDuration={shownDuration}
            shownLoopDuration={shownLoopDuration}
            timelineDuration={timelineDuration}
            trackSlotCount={track.slots.length}
            canEditSlots={phase === 'idle'}
            saving={saving}
            label={label}
            onSeek={onSeek}
            onFill={onFillSlot}
            onEmpty={onEmptySlot}
            onRemove={onRemoveSlot}
          />
        )}
      </div>
      {!editing && phase === 'idle' ? (
        <TrackAddFrame
          label={label}
          saving={saving}
          open={addSlotTrackId === track.id}
          onOpen={onOpenAddSlot}
          onAddCopy={onAddCopy}
          onAddEmpty={onAddEmpty}
        />
      ) : (
        <div className="flex w-8 shrink-0 flex-col items-center justify-center gap-1 sm:w-9" data-add-slot="" />
      )}
    </article>
  )
}
