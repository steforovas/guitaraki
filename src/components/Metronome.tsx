import { useEffect, useRef, useState } from 'react'
import { useLocale } from '../i18n/locale'
import { PauseIcon, PlayIcon } from './icons'

const MIN_BPM = 40
const MAX_BPM = 220
const DEFAULT_BPM = 80
const BEATS = 4
const LOOKAHEAD_SEC = 0.1
const TIMER_MS = 25

export function Metronome() {
  const { t } = useLocale()
  const [bpm, setBpm] = useState(DEFAULT_BPM)
  const [bpmText, setBpmText] = useState(String(DEFAULT_BPM))
  const [playing, setPlaying] = useState(false)
  const [beat, setBeat] = useState(-1)

  const bpmRef = useRef(bpm)
  const playingRef = useRef(false)
  const beatIndexRef = useRef(0)
  const nextTimeRef = useRef(0)
  const timerRef = useRef<number | null>(null)
  const runRef = useRef(0)
  const ctxRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    bpmRef.current = bpm
  }, [bpm])

  useEffect(() => {
    return () => {
      playingRef.current = false
      runRef.current += 1
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      void ctxRef.current?.close()
    }
  }, [])

  function click(time: number, accent: boolean) {
    const ctx = ctxRef.current
    if (!ctx) return

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(accent ? 1400 : 900, time)
    gain.gain.setValueAtTime(accent ? 0.2 : 0.11, time)
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(time)
    osc.stop(time + 0.04)
  }

  function pump() {
    const ctx = ctxRef.current
    if (!ctx || !playingRef.current) return

    while (nextTimeRef.current < ctx.currentTime + LOOKAHEAD_SEC) {
      const index = beatIndexRef.current % BEATS
      const when = nextTimeRef.current
      click(when, index === 0)
      const delay = Math.max(0, (when - ctx.currentTime) * 1000)
      const run = runRef.current
      window.setTimeout(() => {
        if (runRef.current !== run) return
        setBeat(index)
      }, delay)
      nextTimeRef.current += 60 / bpmRef.current
      beatIndexRef.current += 1
    }

    timerRef.current = window.setTimeout(pump, TIMER_MS)
  }

  function stop() {
    playingRef.current = false
    runRef.current += 1
    setPlaying(false)
    setBeat(-1)
    if (timerRef.current === null) return
    window.clearTimeout(timerRef.current)
    timerRef.current = null
  }

  async function toggle() {
    if (playingRef.current) {
      stop()
      return
    }

    const ctx = ctxRef.current ?? new AudioContext()
    ctxRef.current = ctx
    if (ctx.state === 'suspended') await ctx.resume()
    if (ctx.state !== 'running') return

    beatIndexRef.current = 0
    nextTimeRef.current = ctx.currentTime + 0.05
    playingRef.current = true
    setPlaying(true)
    pump()
  }

  function applyBpm(value: number) {
    if (!Number.isFinite(value)) {
      setBpmText(String(bpm))
      return
    }
    const next = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(value)))
    setBpm(next)
    setBpmText(String(next))
  }

  return (
    <section className="mb-8 rounded-md border border-line bg-paper p-3 sm:p-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void toggle()}
          aria-pressed={playing}
          aria-label={playing ? t.pauseMetronome : t.playMetronome}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay"
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium tracking-[0.16em] text-clay uppercase">{t.metronome}</p>
          <div className="mt-2 flex items-center gap-3">
            <input
              type="range"
              min={MIN_BPM}
              max={MAX_BPM}
              value={bpm}
              aria-label={t.bpm}
              onChange={(event) => applyBpm(event.target.valueAsNumber)}
              className="h-1 w-full cursor-pointer accent-ink"
            />
            <label className="flex shrink-0 items-baseline gap-1">
              <input
                type="number"
                min={MIN_BPM}
                max={MAX_BPM}
                value={bpmText}
                aria-label={t.bpm}
                onChange={(event) => setBpmText(event.target.value)}
                onBlur={() => applyBpm(Number(bpmText))}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return
                  applyBpm(Number(bpmText))
                }}
                className="w-14 border-b border-line bg-transparent text-right font-display text-lg leading-none text-ink outline-none focus:border-ink"
              />
              <span className="text-[11px] tracking-wide text-clay uppercase">{t.bpm}</span>
            </label>
          </div>
        </div>
      </div>
      <div className="mt-3 flex gap-1.5 pl-14" aria-hidden="true">
        {Array.from({ length: BEATS }, (_, index) => (
          <span
            key={index}
            className={`size-2 rounded-full ${playing && beat === index ? 'bg-amber' : 'bg-line'}`}
          />
        ))}
      </div>
    </section>
  )
}
