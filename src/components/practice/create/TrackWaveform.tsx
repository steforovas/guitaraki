import {
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { Handle } from '../../../lib/createSession'
import { drawWaveform, GUIDE_BEATS, guideMarks, timeFromLaneX } from '../../../lib/waveform'
import { TrimHandle } from './TrimHandle'

export function TrackWaveform({
  peaks,
  duration,
  timelineDuration,
  playheadTime,
  hidePlayhead = false,
  seekLabel,
  editing = false,
  trimStart = 0,
  trimEnd = 0,
  startLabel,
  endLabel,
  onSeek,
  onTrim,
}: {
  peaks: Float32Array
  duration: number
  timelineDuration: number
  playheadTime: number
  hidePlayhead?: boolean
  seekLabel: string
  editing?: boolean
  trimStart?: number
  trimEnd?: number
  startLabel?: string
  endLabel?: string
  onSeek: (time: number) => void
  onTrim?: (handle: Handle, time: number) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Handle | null>(null)
  const durationRef = useRef(duration)
  const timelineDurationRef = useRef(timelineDuration)
  const onTrimRef = useRef(onTrim)

  useEffect(() => {
    durationRef.current = duration
    timelineDurationRef.current = timelineDuration
    onTrimRef.current = onTrim
  }, [duration, timelineDuration, onTrim])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const draw = () => {
      const contentRatio = timelineDuration > 0 ? Math.min(1, duration / timelineDuration) : 1
      const startRatio = editing && duration > 0 ? trimStart / duration : 0
      const endRatio = editing && duration > 0 ? trimEnd / duration : 1
      drawWaveform(canvas, peaks, {
        startRatio,
        endRatio,
        playheadRatio: editing || hidePlayhead || timelineDuration <= 0 ? null : Math.min(1, playheadTime / timelineDuration),
        dimOutside: editing,
        contentRatio,
      })
    }

    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [peaks, duration, timelineDuration, playheadTime, hidePlayhead, editing, trimStart, trimEnd])

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const wrap = wrapRef.current
    if (!wrap || event.button !== 0 || timelineDuration <= 0) return
    if (editing) return
    const rect = wrap.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    onSeek(ratio * timelineDuration)
  }

  function onHandlePointerDown(handle: Handle, event: ReactPointerEvent<HTMLButtonElement>) {
    if (!editing) return
    event.preventDefault()
    event.stopPropagation()
    dragRef.current = handle
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onHandlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const handle = dragRef.current
    if (!handle) return
    onTrimRef.current?.(handle, timeFromLaneX(wrapRef.current, event.clientX, durationRef.current, timelineDurationRef.current))
  }

  function onHandlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragRef.current) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function onHandleKeyDown(handle: Handle, event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (!editing) return
    const step = event.shiftKey ? 0.5 : 0.05
    const current = handle === 'start' ? trimStart : trimEnd

    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault()
      onTrim?.(handle, current - step)
      return
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      onTrim?.(handle, current + step)
    }
  }

  const startRatio = duration > 0 ? trimStart / duration : 0
  const endRatio = duration > 0 ? trimEnd / duration : 1
  const contentRatio = timelineDuration > 0 ? Math.min(1, duration / timelineDuration) : 1

  return (
    <div
      ref={wrapRef}
      role={editing ? undefined : 'slider'}
      aria-label={editing ? undefined : seekLabel}
      aria-valuemin={editing ? undefined : 0}
      aria-valuemax={editing ? undefined : timelineDuration}
      aria-valuenow={editing ? undefined : Number(playheadTime.toFixed(2))}
      tabIndex={editing ? undefined : 0}
      onPointerDown={onPointerDown}
      className={`absolute inset-0 ${editing ? 'overflow-visible' : 'cursor-pointer overflow-hidden'}`}
    >
      {!editing &&
        guideMarks(timelineDuration).map((mark) => (
          <span
            key={mark.n}
            className={`pointer-events-none absolute top-0 h-full w-px ${mark.n === 1 || (mark.n - 1) % GUIDE_BEATS === 0 ? 'bg-ink/15' : 'bg-ink/8'}`}
            style={{ left: `${mark.ratio * 100}%` }}
          />
        ))}
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
      {hidePlayhead && timelineDuration > 0 && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 z-[2] w-px bg-clay"
          style={{ left: `${Math.min(100, Math.max(0, (playheadTime / timelineDuration) * 100))}%` }}
        />
      )}
      {editing && startLabel && endLabel && (
        <>
          <TrimHandle
            label={startLabel}
            ratio={startRatio * contentRatio}
            value={trimStart}
            duration={duration}
            onPointerDown={(event) => onHandlePointerDown('start', event)}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            onKeyDown={(event) => onHandleKeyDown('start', event)}
          />
          <TrimHandle
            label={endLabel}
            ratio={endRatio * contentRatio}
            value={trimEnd}
            duration={duration}
            onPointerDown={(event) => onHandlePointerDown('end', event)}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            onKeyDown={(event) => onHandleKeyDown('end', event)}
          />
        </>
      )}
    </div>
  )
}
