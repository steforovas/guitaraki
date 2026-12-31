import { useLocale } from '../../../i18n/locale'
import { CloseIcon, EmptyFrameIcon, LoopIcon, PlusIcon } from '../../icons'

export function TrackSlotFrames({
  trackId,
  slots,
  shownDuration,
  shownLoopDuration,
  timelineDuration,
  trackSlotCount,
  canEditSlots,
  saving,
  label,
  onSeek,
  onFill,
  onEmpty,
  onRemove,
}: {
  trackId: string
  slots: boolean[]
  shownDuration: number
  shownLoopDuration: number
  timelineDuration: number
  trackSlotCount: number
  canEditSlots: boolean
  saving: boolean
  label: string
  onSeek: (time: number) => void
  onFill: (index: number) => void
  onEmpty: (index: number) => void
  onRemove: (index: number) => void
}) {
  const { t } = useLocale()

  if (slots.length <= 1) return null

  return (
    <>
      {slots.map((filled, copy) => {
        if (copy === 0) return null
        const copyStart = copy * shownLoopDuration
        const copyLength = Math.min(shownLoopDuration, Math.max(0, shownDuration - copyStart))
        if (copyLength <= 0) return null
        const left = (copyStart / timelineDuration) * 100
        const width = (copyLength / timelineDuration) * 100
        const canEditSlot = canEditSlots && copy < trackSlotCount
        return (
          <div
            key={`${trackId}-copy-${copy}`}
            className={`group/copy absolute inset-y-1 z-[1] rounded-md border border-dashed ${
              filled ? 'border-clay/50 bg-paper' : 'border-ink/25 bg-paper/40'
            }`}
            style={{
              left: `calc(${left}% + 0.12rem)`,
              width: `calc(${width}% - 0.24rem)`,
            }}
            onPointerDown={(event) => {
              if (event.button !== 0 || timelineDuration <= 0) return
              const lane = event.currentTarget.parentElement
              if (!lane) return
              const rect = lane.getBoundingClientRect()
              const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
              onSeek(ratio * timelineDuration)
            }}
          >
            <span className="pointer-events-none absolute inset-0 grid place-items-center px-1 text-center text-[11px] leading-none text-ink/70">
              {filled ? t.repeatFrame : t.pauseFrame}
            </span>
            {canEditSlot && (
              <div className="absolute top-1 right-1 z-10 flex gap-1 opacity-0 transition-opacity pointer-events-none group-hover/copy:pointer-events-auto group-hover/copy:opacity-100 group-focus-within/copy:pointer-events-auto group-focus-within/copy:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100">
                {filled ? (
                  <button
                    type="button"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => onEmpty(copy)}
                    disabled={saving}
                    aria-label={`${t.leaveFrameEmpty} ${label}`}
                    className="grid size-6 place-items-center rounded-full border border-line bg-paper/90 text-ink shadow-sm hover:border-ink/30 disabled:opacity-40 [&_svg]:size-3"
                  >
                    <EmptyFrameIcon />
                  </button>
                ) : (
                  <button
                    type="button"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => onFill(copy)}
                    disabled={saving}
                    aria-label={`${t.fillEmptyFrame} ${label}`}
                    className="grid size-6 place-items-center rounded-full border border-line bg-paper/90 text-ink shadow-sm hover:border-ink/30 disabled:opacity-40 [&_svg]:size-3"
                  >
                    <PlusIcon />
                  </button>
                )}
                <button
                  type="button"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => onRemove(copy)}
                  disabled={saving}
                  aria-label={`${t.removeLoopCopy} ${label}`}
                  className="grid size-6 place-items-center rounded-full border border-line bg-paper/90 text-ink shadow-sm hover:border-ink/30 disabled:opacity-40 [&_svg]:size-3"
                >
                  <CloseIcon />
                </button>
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}

export function TrackAddFrame({
  label,
  saving,
  open,
  onOpen,
  onAddCopy,
  onAddEmpty,
}: {
  label: string
  saving: boolean
  open: boolean
  onOpen: () => void
  onAddCopy: () => void
  onAddEmpty: () => void
}) {
  const { t } = useLocale()

  return (
    <div className="flex w-8 shrink-0 flex-col items-center justify-center gap-1 sm:w-9" data-add-slot="">
      {!open && (
        <button
          type="button"
          onClick={onOpen}
          disabled={saving}
          aria-expanded={false}
          aria-label={`${t.addTrackFrame} ${label}`}
          className="grid size-7 place-items-center rounded-full border border-dashed border-ink/20 bg-sand/70 text-ink/60 transition-colors hover:border-ink/35 hover:bg-sand hover:text-ink/80 disabled:opacity-40 [&_svg]:size-3.5"
        >
          <PlusIcon />
        </button>
      )}
      {open && (
        <>
          <button
            type="button"
            onClick={onAddCopy}
            disabled={saving}
            aria-label={`${t.addLoopCopy} ${label}`}
            className="grid size-7 place-items-center rounded-full border border-dashed border-ink/20 bg-sand/70 text-ink/60 transition-colors hover:border-ink/35 hover:bg-sand hover:text-ink/80 disabled:opacity-40 [&_svg]:size-3.5"
          >
            <LoopIcon />
          </button>
          <button
            type="button"
            onClick={onAddEmpty}
            disabled={saving}
            aria-label={`${t.addEmptyFrame} ${label}`}
            className="grid size-7 place-items-center rounded-full border border-dashed border-ink/20 bg-sand/70 text-ink/60 transition-colors hover:border-ink/35 hover:bg-sand hover:text-ink/80 disabled:opacity-40 [&_svg]:size-3.5"
          >
            <EmptyFrameIcon />
          </button>
        </>
      )}
    </div>
  )
}
