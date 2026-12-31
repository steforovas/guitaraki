import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { formatTime } from '../../../lib/format'

export function TrimHandle({
  label,
  ratio,
  value,
  duration,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onKeyDown,
}: {
  label: string
  ratio: number
  value: number
  duration: number
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => void
}) {
  return (
    <button
      type="button"
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={Number(value.toFixed(2))}
      aria-valuetext={formatTime(value)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className="absolute top-0 z-10 flex h-full w-8 -translate-x-1/2 cursor-ew-resize touch-none flex-col items-center"
      style={{ left: `${ratio * 100}%` }}
    >
      <span className="mt-1 rounded-full bg-ink px-1.5 py-0.5 text-[10px] tracking-wide text-paper uppercase">
        {label}
      </span>
      <span className="mt-1 w-0.5 flex-1 bg-clay" />
      <span className="mb-1 size-3 rounded-full border-2 border-paper bg-clay shadow-sm" />
    </button>
  )
}
