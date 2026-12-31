import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { GUIDE_BEATS, guideMarks } from '../../../lib/waveform'

export function TimelineHeader({
  timelineDuration,
  playheadTime,
  seekLabel,
  playheadLabel,
  onSeek,
}: {
  timelineDuration: number
  playheadTime: number
  seekLabel: string
  playheadLabel: string
  onSeek: (time: number) => void
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const marks = guideMarks(timelineDuration)
  const playRatio = timelineDuration > 0 ? Math.min(1, Math.max(0, playheadTime / timelineDuration)) : 0
  const minLabelPx = 22
  const beatPx = width > 0 && marks.length > 1 ? width / (marks.length - 1) : width
  const labelStep = beatPx >= minLabelPx ? 1 : beatPx * 2 >= minLabelPx ? 2 : GUIDE_BEATS

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return

    const update = () => setWidth(wrap.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [])

  function seekFromEvent(event: ReactPointerEvent<HTMLDivElement>) {
    const wrap = wrapRef.current
    if (!wrap || event.button !== 0 || timelineDuration <= 0) return
    const rect = wrap.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    onSeek(ratio * timelineDuration)
  }

  return (
    <div className="flex items-stretch gap-3 pr-3 sm:gap-4 sm:pr-4">
      <div className="w-52 shrink-0 sm:w-60" />
      <div
        ref={wrapRef}
        role="slider"
        aria-label={seekLabel}
        aria-valuemin={0}
        aria-valuemax={timelineDuration}
        aria-valuenow={Number(playheadTime.toFixed(2))}
        aria-valuetext={playheadLabel}
        tabIndex={0}
        onPointerDown={seekFromEvent}
        className="relative min-w-0 flex-1 cursor-pointer select-none"
      >
        <div className="relative mt-4 h-5">
          {marks.map((mark) => {
            const showLabel = (mark.n - 1) % labelStep === 0
            if (!showLabel) return null
            return (
              <span
                key={mark.n}
                className={`absolute top-0 text-[10px] leading-none ${mark.ratio >= 0.98 ? '-translate-x-full' : mark.ratio > 0 ? '-translate-x-1/2' : ''} ${mark.n === 1 || (mark.n - 1) % GUIDE_BEATS === 0 ? 'font-medium text-ink/70' : 'text-ink/40'}`}
                style={{ left: `${mark.ratio * 100}%` }}
              >
                {mark.n}
              </span>
            )
          })}
        </div>
        <div className="relative mt-1 h-3 overflow-visible">
          {marks.map((mark) => (
            <span
              key={`tick-${mark.n}`}
              className={`absolute top-0 h-full w-px ${mark.n === 1 || (mark.n - 1) % GUIDE_BEATS === 0 ? 'bg-ink/20' : 'bg-ink/10'}`}
              style={{ left: `${mark.ratio * 100}%` }}
            />
          ))}
          <span
            className="absolute top-0 z-10 flex h-full -translate-x-1/2 flex-col items-center"
            style={{ left: `${playRatio * 100}%` }}
          >
            <span className="size-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-clay" />
            <span className="w-0.5 flex-1 bg-clay" />
          </span>
        </div>
      </div>
      <div className="w-8 shrink-0 sm:w-9" />
    </div>
  )
}
