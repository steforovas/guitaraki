import {
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'
import { useLocale } from '../../../i18n/locale'
import type { Handle, Phase } from '../../../lib/createSession'
import { formatTime } from '../../../lib/format'
import type { RecordError } from '../../../lib/recorder'
import { drawWaveform, timeFromClientX } from '../../../lib/waveform'
import {
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  LoopIcon,
  MuteIcon,
  PauseIcon,
  PlayIcon,
  RecordIcon,
  SkipStartIcon,
  StopIcon,
} from '../../icons'
import { TrimHandle } from './TrimHandle'

export function RecordCard({
  phase,
  error,
  duration,
  start,
  end,
  playing,
  reviewLoop,
  playhead,
  peaks,
  peaksRef,
  onLivePeaksRef,
  durationRef,
  startRatio,
  endRatio,
  shownTime,
  shownTotal,
  overdubIdle,
  mutedArmed,
  idleAction,
  idleHint,
  trackCount,
  recordMuted,
  recordMenuOpen,
  errorMessage,
  onStartRecording,
  onStopRecording,
  onSeekReview,
  onTogglePlay,
  onToggleReviewLoop,
  onDiscard,
  onKeep,
  onMoveHandle,
  onBeginTrim,
  onToggleRecordMenu,
  onCloseRecordMenu,
  onToggleRecordMuted,
}: {
  phase: Phase
  error: RecordError | null
  duration: number
  start: number
  end: number
  playing: boolean
  reviewLoop: boolean
  playhead: number
  peaks: Float32Array
  peaksRef: RefObject<number[]>
  onLivePeaksRef: RefObject<() => void>
  durationRef: RefObject<number>
  startRatio: number
  endRatio: number
  shownTime: number
  shownTotal: number
  overdubIdle: boolean
  mutedArmed: boolean
  idleAction: string
  idleHint: string
  trackCount: number
  recordMuted: boolean
  recordMenuOpen: boolean
  errorMessage: (code: RecordError) => string
  onStartRecording: (monitor: boolean) => void
  onStopRecording: () => void
  onSeekReview: (time: number) => void
  onTogglePlay: () => void
  onToggleReviewLoop: () => void
  onDiscard: () => void
  onKeep: () => void
  onMoveHandle: (handle: Handle, time: number) => void
  onBeginTrim: (handle: Handle) => boolean
  onToggleRecordMenu: () => void
  onCloseRecordMenu: () => void
  onToggleRecordMuted: () => void
}) {
  const { t } = useLocale()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const recordMenuRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Handle | null>(null)
  const startRef = useRef(start)
  const endRef = useRef(end)
  const playheadRef = useRef(playhead)
  const phaseRef = useRef(phase)
  const peaksStateRef = useRef(peaks)
  const drawRef = useRef(() => {})

  useEffect(() => {
    startRef.current = start
    endRef.current = end
    playheadRef.current = playhead
    phaseRef.current = phase
    peaksStateRef.current = peaks
  }, [start, end, playhead, phase, peaks])

  useEffect(() => {
    drawRef.current = () => {
      const canvas = canvasRef.current
      if (!canvas) return

      const livePeaks = phaseRef.current === 'recording' ? Float32Array.from(peaksRef.current) : peaksStateRef.current
      const review = phaseRef.current === 'review' && durationRef.current > 0
      drawWaveform(canvas, livePeaks, {
        startRatio: review ? startRef.current / durationRef.current : 0,
        endRatio: review ? endRef.current / durationRef.current : 1,
        playheadRatio: review ? playheadRef.current / durationRef.current : null,
        dimOutside: review,
        contentRatio: 1,
      })
    }
    onLivePeaksRef.current = () => drawRef.current()
    drawRef.current()
    return () => {
      onLivePeaksRef.current = () => {}
    }
  })

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return

    const observer = new ResizeObserver(() => drawRef.current())
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!recordMenuOpen) return

    function onPointer(event: PointerEvent) {
      if (recordMenuRef.current?.contains(event.target as Node)) return
      onCloseRecordMenu()
    }

    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      onCloseRecordMenu()
    }

    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [onCloseRecordMenu, recordMenuOpen])

  function onWavePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    if (phase === 'idle') {
      if ((event.target as HTMLElement).closest('button')) return
      onStartRecording(!(trackCount > 0 && recordMuted))
      return
    }
    if (phase === 'recording') {
      onStopRecording()
      return
    }
    if (phase !== 'review' || durationRef.current <= 0) return
    if ((event.target as HTMLElement).closest('button')) return
    onSeekReview(timeFromClientX(wrapRef.current, event.clientX, durationRef.current))
  }

  function onHandlePointerDown(handle: Handle, event: ReactPointerEvent<HTMLButtonElement>) {
    if (!onBeginTrim(handle)) return
    event.preventDefault()
    dragRef.current = handle
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onHandlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const handle = dragRef.current
    if (!handle) return
    onMoveHandle(handle, timeFromClientX(wrapRef.current, event.clientX, durationRef.current))
  }

  function onHandlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragRef.current) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function onHandleKeyDown(handle: Handle, event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (phase !== 'review') return
    const step = event.shiftKey ? 0.5 : 0.05
    const current = handle === 'start' ? start : end

    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault()
      onMoveHandle(handle, current - step)
      return
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      onMoveHandle(handle, current + step)
    }
  }

  return (
    <section className="rounded-lg border border-line/70 bg-paper p-3 sm:p-4">
      <div
        ref={wrapRef}
        role={phase === 'review' ? 'slider' : phase === 'idle' || phase === 'recording' ? 'button' : undefined}
        aria-label={phase === 'review' ? t.seekWaveform : phase === 'idle' ? idleAction : phase === 'recording' ? t.stopRecord : undefined}
        aria-valuemin={phase === 'review' ? start : undefined}
        aria-valuemax={phase === 'review' ? end : undefined}
        aria-valuenow={phase === 'review' ? Number(playhead.toFixed(2)) : undefined}
        tabIndex={phase === 'review' || phase === 'idle' || phase === 'recording' ? 0 : undefined}
        onPointerDown={onWavePointerDown}
        onKeyDown={(event) => {
          if (phase !== 'idle' && phase !== 'recording') return
          if (event.key !== 'Enter') return
          if ((event.target as HTMLElement).closest('button')) return
          event.preventDefault()
          event.stopPropagation()
          if (phase === 'idle') {
            onStartRecording(!(trackCount > 0 && recordMuted))
            return
          }
          onStopRecording()
        }}
        className={`group relative h-36 overflow-visible rounded-md bg-sand transition-colors sm:h-40 ${phase === 'review' || phase === 'idle' || phase === 'recording' ? 'cursor-pointer' : ''} ${phase === 'idle' || phase === 'recording' ? 'hover:bg-line/70' : ''}`}
      >
        <canvas ref={canvasRef} className="block h-full w-full rounded-md" />

        {phase === 'idle' && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div ref={recordMenuRef} className="pointer-events-auto relative flex w-full flex-col items-center gap-2 px-4">
              <div className="flex items-center overflow-hidden rounded-full bg-clay text-paper shadow-sm transition-colors group-hover:bg-ink">
                <button
                  type="button"
                  aria-label={idleAction}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => onStartRecording(!mutedArmed)}
                  className="grid size-12 place-items-center"
                >
                  {overdubIdle ? (
                    <span className="flex items-center gap-0.5">
                      {mutedArmed ? <MuteIcon /> : <PlayIcon />}
                      <RecordIcon />
                    </span>
                  ) : (
                    <RecordIcon />
                  )}
                </button>
                {overdubIdle && (
                  <button
                    type="button"
                    aria-label={t.recordOptions}
                    aria-haspopup="menu"
                    aria-expanded={recordMenuOpen}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation()
                      onToggleRecordMenu()
                    }}
                    className="grid h-12 w-8 place-items-center border-l border-paper/25"
                  >
                    <ChevronDownIcon />
                  </button>
                )}
              </div>
              {overdubIdle && recordMenuOpen && (
                <div
                  role="menu"
                  className="absolute top-full left-1/2 z-20 mt-2 min-w-40 -translate-x-1/2 rounded-md border border-line bg-paper py-1 shadow-sm"
                >
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={mutedArmed}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={onToggleRecordMuted}
                    className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-ink hover:bg-sand ${mutedArmed ? 'bg-sand' : ''}`}
                  >
                    <MuteIcon />
                    {t.recordMuted}
                  </button>
                </div>
              )}
              <span className="max-w-[30rem] text-center text-xs text-ink/50 transition-colors group-hover:text-ink/70">{idleHint}</span>
            </div>
          </div>
        )}

        {phase === 'recording' && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="flex w-full flex-col items-center gap-2 px-4">
              <span className="grid size-12 place-items-center rounded-full bg-ink text-paper shadow-sm transition-colors group-hover:bg-clay">
                <StopIcon />
              </span>
              <span className="rounded-full bg-sand/80 px-2 py-0.5 text-xs text-ink/60 transition-colors group-hover:text-ink/75">{t.spaceHint}</span>
              {trackCount > 0 && !recordMuted && (
                <span className="max-w-[30rem] text-center text-xs text-ink/50 transition-colors group-hover:text-ink/70">{t.recordHeadphonesHint}</span>
              )}
            </div>
          </div>
        )}

        {phase === 'decoding' && (
          <p className="pointer-events-none absolute inset-0 grid place-items-center bg-sand/70 text-sm text-ink/55">
            {t.decoding}
          </p>
        )}

        {phase === 'review' && duration > 0 && (
          <>
            <TrimHandle
              label={t.startHandle}
              ratio={startRatio}
              value={start}
              duration={duration}
              onPointerDown={(event) => onHandlePointerDown('start', event)}
              onPointerMove={onHandlePointerMove}
              onPointerUp={onHandlePointerUp}
              onKeyDown={(event) => onHandleKeyDown('start', event)}
            />
            <TrimHandle
              label={t.endHandle}
              ratio={endRatio}
              value={end}
              duration={duration}
              onPointerDown={(event) => onHandlePointerDown('end', event)}
              onPointerMove={onHandlePointerMove}
              onPointerUp={onHandlePointerUp}
              onKeyDown={(event) => onHandleKeyDown('end', event)}
            />
          </>
        )}
      </div>

      {phase !== 'idle' && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {phase === 'review' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={playing ? t.pauseSelection : t.playSelection}
                className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay"
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <button
                type="button"
                onClick={() => onSeekReview(start)}
                aria-label={t.goToStart}
                className="grid size-12 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30"
              >
                <SkipStartIcon />
              </button>
              <button
                type="button"
                onClick={onToggleReviewLoop}
                aria-pressed={reviewLoop}
                aria-label={t.loop}
                className={`grid size-12 shrink-0 place-items-center rounded-full transition-colors ${
                  reviewLoop ? 'bg-ink text-paper' : 'border border-line bg-sand text-ink hover:border-ink/30'
                }`}
              >
                <LoopIcon />
              </button>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="font-display text-lg leading-tight text-ink">
              {phase === 'recording' ? (
                <>
                  {t.recording}
                  <span className="recording-dots" aria-hidden="true" />
                </>
              ) : phase === 'review' ? (
                t.trimHint
              ) : (
                t.decoding
              )}
            </p>
            <p className="mt-1 text-xs text-ink/50">
              {phase === 'review'
                ? `${formatTime(start)} – ${formatTime(end)} · ${formatTime(shownTime)}`
                : `${formatTime(shownTime)} / ${formatTime(shownTotal)}`}
            </p>
          </div>

          {phase === 'review' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onDiscard}
                aria-label={t.discardTake}
                className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30"
              >
                <CloseIcon />
              </button>
              <button
                type="button"
                onClick={onKeep}
                aria-label={t.keepTake}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay"
              >
                <CheckIcon />
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="mt-4 text-sm text-clay" role="alert">
          {errorMessage(error)}
        </p>
      )}
    </section>
  )
}
