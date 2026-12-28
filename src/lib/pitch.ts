export const TUNER_FFT_SIZE = 4096
export const IN_TUNE_CENTS = 5

const MIN_FREQ = 36
const MAX_FREQ = 1400
const YIN_THRESHOLD = 0.15
const RMS_GATE = 0.012
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

export type PitchReading = {
  freq: number
  note: string
  octave: number
  cents: number
}

export function isMicSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
}

export function rms(samples: Float32Array) {
  let sum = 0
  for (let i = 0; i < samples.length; i += 1) {
    const value = samples[i] ?? 0
    sum += value * value
  }
  if (samples.length === 0) return 0
  return Math.sqrt(sum / samples.length)
}

export function centsBetween(freq: number, target: number) {
  return 1200 * Math.log2(freq / target)
}

export function noteFromFreq(freq: number) {
  const midi = Math.round(69 + 12 * Math.log2(freq / 440))
  const name = NOTE_NAMES[((midi % 12) + 12) % 12] ?? 'A'
  const octave = Math.floor(midi / 12) - 1
  const target = 440 * 2 ** ((midi - 69) / 12)
  return { note: name, octave, cents: centsBetween(freq, target), midi }
}

export function readingFromFreq(freq: number): PitchReading {
  const detected = noteFromFreq(freq)
  return {
    freq,
    note: detected.note,
    octave: detected.octave,
    cents: detected.cents,
  }
}

export function freqFromMidi(midi: number) {
  return 440 * 2 ** ((midi - 69) / 12)
}

export function detectPitch(samples: Float32Array, sampleRate: number) {
  if (rms(samples) < RMS_GATE) return null

  const half = Math.floor(samples.length / 2)
  if (half < 2) return null

  const yin = new Float32Array(half)
  for (let tau = 1; tau < half; tau += 1) {
    let sum = 0
    for (let i = 0; i < half; i += 1) {
      const delta = (samples[i] ?? 0) - (samples[i + tau] ?? 0)
      sum += delta * delta
    }
    yin[tau] = sum
  }

  yin[0] = 1
  let running = 0
  for (let tau = 1; tau < half; tau += 1) {
    running += yin[tau] ?? 0
    yin[tau] = running === 0 ? 1 : ((yin[tau] ?? 0) * tau) / running
  }

  const minTau = Math.max(2, Math.floor(sampleRate / MAX_FREQ))
  const maxTau = Math.min(half - 1, Math.ceil(sampleRate / MIN_FREQ))
  let tau = minTau
  let found = -1

  while (tau <= maxTau) {
    if ((yin[tau] ?? 1) < YIN_THRESHOLD) {
      while (tau + 1 <= maxTau && (yin[tau + 1] ?? 1) < (yin[tau] ?? 1)) tau += 1
      found = tau
      break
    }
    tau += 1
  }

  if (found < 0) return null

  const prev = yin[found - 1] ?? yin[found] ?? 0
  const current = yin[found] ?? 0
  const next = yin[found + 1] ?? current
  const denom = 2 * (2 * current - next - prev)
  const shift = denom === 0 ? 0 : (next - prev) / denom
  const period = found + shift
  if (period <= 0) return null

  const freq = sampleRate / period
  if (freq < MIN_FREQ || freq > MAX_FREQ) return null
  return freq
}
