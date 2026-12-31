import type { SessionTrack } from './createSession'

export type TrackVoice = {
  id: string
  source: AudioBufferSourceNode
  gain: GainNode
}

export const ANALYSER_SIZE = 2048

export function ensureAudioContext(current: AudioContext | null) {
  return current ?? new AudioContext()
}

export function trackGain(track: SessionTrack) {
  if (track.muted) return 0
  return track.volume
}

export function playBuffer(
  ctx: AudioContext,
  track: SessionTrack,
  onEnded: () => void,
  offset: number,
  silent = false,
  loopBuffer?: AudioBuffer,
): TrackVoice {
  const source = ctx.createBufferSource()
  const gain = ctx.createGain()
  const buffer = loopBuffer ?? track.buffer
  source.buffer = buffer
  if (loopBuffer) source.loop = true
  gain.gain.value = silent ? 0 : trackGain(track)
  source.connect(gain)
  gain.connect(ctx.destination)
  source.onended = onEnded
  const startAt = Math.min(Math.max(0, offset), Math.max(0, buffer.duration - 0.01))
  source.start(0, loopBuffer && buffer.duration > 0 ? startAt % buffer.duration : startAt)
  return { id: track.id, source, gain }
}

export function stopSource(source: AudioBufferSourceNode | null) {
  if (!source) return
  source.onended = null
  try {
    source.stop()
  } catch {
    // already stopped
  }
}

export function stopVoices(voices: TrackVoice[]) {
  for (const voice of voices) {
    stopSource(voice.source)
    voice.gain.disconnect()
  }
}
