import { useLocale } from '../../../i18n/locale'
import type { Phase, SessionTrack } from '../../../lib/createSession'
import { CheckIcon, CloseIcon, LoopIcon, MoreIcon, MuteIcon, PauseIcon, PlayIcon } from '../../icons'
import { InlineRename } from './InlineRename'

export function TrackControls({
  track,
  label,
  active,
  editing,
  menuOpen,
  phase,
  saving,
  deleting,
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
}: {
  track: SessionTrack
  label: string
  active: boolean
  editing: boolean
  menuOpen: boolean
  phase: Phase
  saving: boolean
  deleting: boolean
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
}) {
  const { t } = useLocale()

  return (
    <div
      className={`relative my-1 flex w-52 shrink-0 flex-col gap-2 overflow-visible rounded-md px-2 py-2 sm:w-60 sm:px-3 ${
        menuOpen ? 'z-20' : 'hover:z-20'
      } border bg-paper ${track.looped ? 'border-dashed border-sea' : 'border-transparent'}`}
    >
      <div className="flex items-center gap-1.5">
        <div className="min-w-0 flex-1">
          <InlineRename
            value={label}
            draftValue={label}
            label={`${t.renameTrack} ${label}`}
            disabled={saving}
            className="w-full min-w-0 cursor-text truncate bg-transparent text-left font-display text-sm leading-tight text-ink sm:text-base"
            inputClassName="w-full min-w-0 bg-transparent font-display text-sm leading-tight text-ink outline-none sm:text-base"
            onCommit={onRename}
          />
        </div>
        <div className="group/loop relative shrink-0">
          <button
            type="button"
            onClick={onToggleLoop}
            disabled={saving || phase !== 'idle'}
            aria-pressed={track.looped}
            aria-label={`${t.markTrackLoop} ${label}`}
            className={`grid size-6 place-items-center rounded-full transition-colors disabled:opacity-40 [&_svg]:size-3 ${
              track.looped ? 'bg-sea text-paper' : 'border border-line bg-sand text-ink/70 hover:border-ink/30'
            }`}
          >
            <LoopIcon />
          </button>
          <span
            role="tooltip"
            className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1 hidden w-max max-w-44 -translate-x-1/2 rounded-md border border-line bg-paper px-2 py-1 text-center text-[11px] leading-snug text-ink shadow-sm group-hover/loop:block group-has-[:focus-visible]/loop:block"
          >
            {t.markTrackLoop}
          </span>
        </div>
        {editing ? (
          <div className="flex animate-pop items-center gap-1.5">
            <button
              type="button"
              onClick={onCancelEdit}
              aria-label={`${t.discardTrackEdit} ${label}`}
              className="grid size-6 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30 [&_svg]:size-3"
            >
              <CloseIcon />
            </button>
            <button
              type="button"
              onClick={onConfirmEdit}
              aria-label={`${t.keepTrackEdit} ${label}`}
              className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay [&_svg]:size-3"
            >
              <CheckIcon />
            </button>
          </div>
        ) : (
          <div className="relative shrink-0" data-track-menu="">
            <button
              type="button"
              aria-label={`${t.trackMenu} ${label}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              disabled={saving || deleting}
              onClick={onToggleMenu}
              className="grid size-6 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30 disabled:opacity-40 [&_svg]:size-3"
            >
              <MoreIcon />
            </button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute top-full right-0 z-20 mt-1 min-w-28 rounded-md border border-line bg-paper py-1 shadow-sm"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={onEdit}
                  className="block w-full px-3 py-1.5 text-left text-sm text-ink hover:bg-sand"
                >
                  {t.editTrack}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={onDelete}
                  className="block w-full px-3 py-1.5 text-left text-sm text-ink hover:bg-sand"
                >
                  {t.deleteTrack}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onTogglePlay}
          disabled={saving}
          aria-label={active ? `${t.pauseTrack} ${label}` : `${t.playTrack} ${label}`}
          className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay disabled:opacity-40 [&_svg]:size-3"
        >
          {active ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          disabled={saving}
          aria-pressed={track.muted}
          aria-label={`${t.muteTrack} ${label}`}
          className={`grid size-6 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-40 [&_svg]:size-3 ${
            track.muted ? 'bg-ink text-paper' : 'border border-line bg-sand text-ink hover:border-ink/30'
          }`}
        >
          <MuteIcon />
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={track.volume}
          disabled={saving}
          aria-label={`${t.trackVolume} ${label}`}
          onChange={(event) => onVolume(event.target.valueAsNumber)}
          className="h-1 w-full min-w-0 flex-1 cursor-pointer accent-clay disabled:opacity-40"
        />
      </div>
    </div>
  )
}
