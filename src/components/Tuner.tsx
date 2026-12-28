import { useEffect, useRef, useState } from 'react'
import { useLocale } from '../i18n/locale'
import {
  detectPitch,
  IN_TUNE_CENTS,
  isMicSupported,
  readingFromFreq,
  TUNER_FFT_SIZE,
  type PitchReading,
} from '../lib/pitch'
import { mapRecordError, stopStream, type RecordError } from '../lib/recorder'
import { PlayIcon, StopIcon } from './icons'

const HISTORY = 5
const HOLD_MISSES = 6
const NEEDLE_CENTS = 50
const DETECT_EVERY = 3

export function Tuner() {
  const { t } = useLocale()
  const [listening, setListening] = useState(false)
  const [reading, setReading] = useState<PitchReading | null>(null)
  const [error, setError] = useState<RecordError | null>(null)

  const listeningRef = useRef(false)
  const ctxRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const samplesRef = useRef<Float32Array<ArrayBuffer> | null>(null)
  const rafRef = useRef(0)
  const historyRef = useRef<number[]>([])
  const missesRef = useRef(0)
  const frameRef = useRef(0)

  useEffect(() => {
    return () => {
      releaseMic()
      void ctxRef.current?.close()
    }
  }, [])

  function releaseMic() {
    listeningRef.current = false
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = 0
    stopStream(streamRef.current)
    streamRef.current = null
    analyserRef.current = null
    samplesRef.current = null
    historyRef.current = []
    missesRef.current = 0
    frameRef.current = 0
  }

  function stopListening() {
    releaseMic()
    setListening(false)
    setReading(null)
  }

  function tick() {
    const analyser = analyserRef.current
    const samples = samplesRef.current
    const ctx = ctxRef.current
    if (!listeningRef.current || !analyser || !samples || !ctx) return

    frameRef.current += 1
    if (frameRef.current % DETECT_EVERY === 0) {
      analyser.getFloatTimeDomainData(samples)
      const freq = detectPitch(samples, ctx.sampleRate)

      if (freq) {
        const history = historyRef.current
        history.push(freq)
        if (history.length > HISTORY) history.shift()
        missesRef.current = 0
        setReading(readingFromFreq(median(history)))
      }

      if (!freq) {
        missesRef.current += 1
        if (missesRef.current > HOLD_MISSES) {
          historyRef.current = []
          setReading(null)
        }
      }
    }

    rafRef.current = requestAnimationFrame(tick)
  }

  async function startListening() {
    setError(null)

    if (!isMicSupported()) {
      setError('unsupported')
      return
    }

    try {
      const ctx = ctxRef.current ?? new AudioContext()
      ctxRef.current = ctx
      if (ctx.state === 'suspended') await ctx.resume()
      if (ctx.state !== 'running') {
        setError('failed')
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      streamRef.current = stream

      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = TUNER_FFT_SIZE
      analyser.smoothingTimeConstant = 0
      source.connect(analyser)
      analyserRef.current = analyser
      samplesRef.current = new Float32Array(new ArrayBuffer(analyser.fftSize * 4))

      listeningRef.current = true
      setListening(true)
      rafRef.current = requestAnimationFrame(tick)
    } catch (caught) {
      stopStream(streamRef.current)
      streamRef.current = null
      setError(mapRecordError(caught))
    }
  }

  function toggle() {
    if (listeningRef.current) {
      stopListening()
      return
    }
    void startListening()
  }

  const cents = reading ? reading.cents : 0
  const inTune = Boolean(reading && Math.abs(cents) <= IN_TUNE_CENTS)
  const needle = Math.max(-1, Math.min(1, cents / NEEDLE_CENTS))
  const tone = !reading ? 'text-ink/35' : inTune ? 'text-sea' : cents < 0 ? 'text-clay' : 'text-amber'

  return (
    <div>
      <section className="flex w-full items-center rounded-md border border-line bg-paper px-5 py-4 sm:px-8 sm:py-5">
        <div className="flex w-full items-center gap-4 sm:gap-5">
          <button
            type="button"
            onClick={toggle}
            aria-pressed={listening}
            aria-label={listening ? t.stopTuner : t.listenTuner}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay [&_svg]:size-4"
          >
            {listening ? <StopIcon /> : <PlayIcon />}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className={`font-display text-4xl leading-none font-semibold ${tone}`}>
                {reading ? reading.note : '–'}
                {reading && <span className="ml-1 text-lg font-medium text-ink/40">{reading.octave}</span>}
              </p>
              <p className={`shrink-0 text-xs tracking-wide uppercase ${tone}`}>
                {statusLabel(reading, inTune, t)}
                {reading ? ` ${formatCents(cents)}` : ''}
              </p>
            </div>

            <div className="relative mt-3 h-2 rounded-full bg-line" aria-hidden="true">
              <span className="absolute top-1/2 left-1/2 h-4 w-px -translate-x-1/2 -translate-y-1/2 bg-ink/25" />
              {reading && (
                <span
                  className={`absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    inTune ? 'bg-sea' : cents < 0 ? 'bg-clay' : 'bg-amber'
                  }`}
                  style={{ left: `${50 + needle * 50}%` }}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <p className="mt-3 text-sm text-clay" role="alert">
          {errorMessage(error, t)}
        </p>
      )}
    </div>
  )
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? 0
}

function formatCents(cents: number) {
  const rounded = Math.round(cents)
  if (rounded > 0) return `+${rounded}`
  return String(rounded)
}

function statusLabel(
  reading: PitchReading | null,
  inTune: boolean,
  t: { tunerIdle: string; inTune: string; flat: string; sharp: string },
) {
  if (!reading) return t.tunerIdle
  if (inTune) return t.inTune
  if (reading.cents < 0) return t.flat
  return t.sharp
}

function errorMessage(
  error: RecordError,
  t: { tunerMicDenied: string; tunerMicMissing: string; tunerUnsupported: string; tunerFailed: string },
) {
  if (error === 'denied') return t.tunerMicDenied
  if (error === 'missing') return t.tunerMicMissing
  if (error === 'unsupported') return t.tunerUnsupported
  return t.tunerFailed
}
