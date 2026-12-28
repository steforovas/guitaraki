import { useEffect, useRef, useState } from 'react'
import { tunings } from '../data/tunings'
import { pick } from '../i18n/messages'
import { useLocale } from '../i18n/locale'
import {
  detectPitch,
  freqFromMidi,
  IN_TUNE_CENTS,
  isMicSupported,
  readingFromFreq,
  TUNER_FFT_SIZE,
  type PitchReading,
} from '../lib/pitch'
import { pluckBuffer } from '../lib/pluck'
import { mapRecordError, stopStream, type RecordError } from '../lib/recorder'
import { PlayIcon, StopIcon } from './icons'

const HISTORY = 5
const HOLD_MISSES = 6
const NEEDLE_CENTS = 50
const DETECT_EVERY = 3
const TONE_SEC = 1.8

export function Tuner() {
  const { locale, t } = useLocale()
  const [listening, setListening] = useState(false)
  const [reading, setReading] = useState<PitchReading | null>(null)
  const [error, setError] = useState<RecordError | null>(null)
  const [playingNote, setPlayingNote] = useState<string | null>(null)

  const listeningRef = useRef(false)
  const ctxRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const samplesRef = useRef<Float32Array<ArrayBuffer> | null>(null)
  const rafRef = useRef(0)
  const historyRef = useRef<number[]>([])
  const missesRef = useRef(0)
  const frameRef = useRef(0)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const toneTimerRef = useRef<number | null>(null)
  const tonePlayingRef = useRef(false)

  useEffect(() => {
    return () => {
      stopTone()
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
      const freq = tonePlayingRef.current ? null : detectPitch(samples, ctx.sampleRate)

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

  function stopTone() {
    tonePlayingRef.current = false
    if (toneTimerRef.current !== null) {
      window.clearTimeout(toneTimerRef.current)
      toneTimerRef.current = null
    }
    try {
      sourceRef.current?.stop()
    } catch {
      // source may already have stopped
    }
    sourceRef.current?.disconnect()
    gainRef.current?.disconnect()
    sourceRef.current = null
    gainRef.current = null
  }

  async function playNote(id: string, midi: number) {
    const ctx = ctxRef.current ?? new AudioContext()
    ctxRef.current = ctx
    if (ctx.state === 'suspended') await ctx.resume()
    if (ctx.state !== 'running') return

    stopTone()

    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = pluckBuffer(ctx, freqFromMidi(midi), TONE_SEC)
    gain.gain.value = 1
    source.connect(gain)
    gain.connect(ctx.destination)
    source.start()
    sourceRef.current = source
    gainRef.current = gain
    tonePlayingRef.current = true
    setPlayingNote(id)
    toneTimerRef.current = window.setTimeout(() => {
      toneTimerRef.current = null
      tonePlayingRef.current = false
      setPlayingNote(null)
    }, TONE_SEC * 1000)
  }

  const cents = reading ? reading.cents : 0
  const inTune = Boolean(reading && Math.abs(cents) <= IN_TUNE_CENTS)
  const needle = Math.max(-1, Math.min(1, cents / NEEDLE_CENTS))
  const tone = !reading ? 'text-ink/35' : inTune ? 'text-sea' : cents < 0 ? 'text-clay' : 'text-amber'
  const idlePrompt = listening && !reading

  return (
    <div>
      <section className="w-full rounded-md border border-line bg-paper px-5 py-4 sm:px-8 sm:py-5">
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
              <p
                key={idlePrompt ? 'idle' : 'status'}
                className={`shrink-0 tracking-wide ${
                  idlePrompt ? 'animate-pop origin-right text-sm text-ink/70' : `text-xs uppercase ${tone}`
                }`}
              >
                {statusLabel(reading, inTune, listening, t)}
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

        <div className="mt-5 border-t border-line pt-4">
          <ul className="flex flex-col gap-4">
            {tunings.map((tuning) => (
              <li key={tuning.id}>
                <p className="mb-2 text-xs font-medium tracking-[0.18em] text-clay uppercase">
                  {pick(locale, tuning.title)}
                </p>
                <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                  {tuning.notes.map((item, index) => {
                    const id = `${tuning.id}-${index}`
                    const stringNumber = tuning.notes.length - index
                    const active = playingNote === id
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => void playNote(id, item.midi)}
                        aria-label={t.playTuningNote.replace('{note}', item.note).replace('{string}', String(stringNumber))}
                        className={`flex flex-col items-center rounded-md px-1 py-2.5 transition-colors ${
                          active ? 'bg-ink text-paper' : 'bg-sand text-ink hover:bg-line/70'
                        }`}
                      >
                        <span className="font-display text-lg leading-none font-semibold">{item.note}</span>
                        <span
                          className={`mt-1.5 grid size-5 place-items-center rounded-full border text-[11px] leading-none ${
                            active ? 'border-paper/45 text-paper' : 'border-ink/20 text-ink/55'
                          }`}
                        >
                          {stringNumber}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </li>
            ))}
          </ul>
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
  listening: boolean,
  t: { tunerIdle: string; inTune: string; flat: string; sharp: string },
) {
  if (!reading) return listening ? t.tunerIdle : ''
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
