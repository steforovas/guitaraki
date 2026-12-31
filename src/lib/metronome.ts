export const MIN_BPM = 40
export const MAX_BPM = 220
export const DEFAULT_BPM = 80
export const METRONOME_BEATS = 4
export const LOOKAHEAD_SEC = 0.1
export const TIMER_MS = 25

export function playMetronomeClick(ctx: AudioContext, time: number, accent: boolean) {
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

export function clampBpm(value: number) {
  if (!Number.isFinite(value)) return null
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(value)))
}
