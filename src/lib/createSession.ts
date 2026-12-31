import {
  arrangeBuffer,
  clampRepeatCount,
  clampSlots,
  decodeRecording,
  filledSlots,
  MIN_SELECTION,
  peaksFromBuffer,
  sliceBuffer,
} from './recorder'
import { liveLoopVisual as liveLoopVisualFromTrack, WAVE_BUCKETS } from './waveform'

export type Phase = 'idle' | 'recording' | 'decoding' | 'review'
export type Handle = 'start' | 'end'

export type SessionTrack = {
  id: string
  name: string | null
  source: AudioBuffer
  blob?: Blob
  sourcePeaks: Float32Array
  sourceDuration: number
  start: number
  end: number
  buffer: AudioBuffer
  peaks: Float32Array
  duration: number
  volume: number
  muted: boolean
  repeatCount: number
  slots: boolean[]
  looped: boolean
}

let heldHistory: { projectId: string; stack: SessionTrack[][] } | null = null

export function mixFingerprint(tracks: SessionTrack[]) {
  return tracks
    .map(
      (track) =>
        `${track.id}:${track.start}:${track.end}:${track.volume}:${track.muted}:${track.slots.map((filled) => (filled ? 1 : 0)).join('')}:${track.looped ? 1 : 0}`,
    )
    .join('|')
}

export function playbackFromTrim(
  ctx: AudioContext,
  source: AudioBuffer,
  start: number,
  end: number,
  slots: boolean[],
) {
  const nextSlots = clampSlots(slots)
  const loop = sliceBuffer(ctx, source, start, end)
  const buffer = arrangeBuffer(ctx, loop, nextSlots)
  return {
    slots: nextSlots,
    repeatCount: nextSlots.length,
    buffer,
    peaks: peaksFromBuffer(buffer, WAVE_BUCKETS),
    duration: buffer.duration,
  }
}

export function loopCopiesToCover(loopDuration: number, timeline: number, current: number) {
  if (loopDuration <= 0) return clampRepeatCount(current)
  // only whole copies that stay inside the mix
  const needed = Math.max(1, Math.floor((timeline + 1e-6) / loopDuration))
  return Math.max(clampRepeatCount(current), needed)
}

export function fillLoopedTracks(ctx: AudioContext, tracks: SessionTrack[]) {
  const timeline = Math.max(...tracks.map((track) => track.duration), 0)
  return tracks.map((track) => {
    if (!track.looped) return track
    if (track.slots.some((filled) => !filled)) return track
    const copies = loopCopiesToCover(track.end - track.start, timeline, track.slots.length)
    if (copies === track.slots.length) return track
    return {
      ...track,
      ...playbackFromTrim(ctx, track.source, track.start, track.end, filledSlots(copies)),
    }
  })
}

export function liveLoopVisual(track: SessionTrack, timeline: number) {
  return liveLoopVisualFromTrack(track, timeline)
}

export function nameFingerprint(tracks: SessionTrack[]) {
  return tracks.map((track) => `${track.id}:${track.name ?? ''}`).join('|')
}

export function dropTrackFingerprint(fingerprint: string, trackId: string) {
  if (!fingerprint) return fingerprint
  return fingerprint
    .split('|')
    .filter((part) => part && !part.startsWith(`${trackId}:`))
    .join('|')
}

export function trackDisplayName(track: SessionTrack, index: number, fallback: string) {
  const custom = track.name?.trim()
  if (custom) return custom
  return fallback.replace('{n}', String(index + 1))
}

export function cloneTracks(current: SessionTrack[]) {
  return current.map((track) => ({ ...track, slots: [...track.slots] }))
}

export function peekHeldHistory(projectId: string | undefined) {
  if (!projectId || heldHistory?.projectId !== projectId) return null
  return heldHistory.stack
}

export function holdCreateHistory(projectId: string, stack: SessionTrack[][]) {
  heldHistory = { projectId, stack }
}

export function clearHeldHistory() {
  heldHistory = null
}

export async function sessionTracksFromAudio(
  ctx: AudioContext,
  items: {
    id: string
    name?: string | null
    blob: Blob
    start: number
    end: number
    volume: number
    muted: boolean
    repeatCount?: number
    slots?: boolean[]
    looped?: boolean
  }[],
) {
  const next: SessionTrack[] = []
  for (const item of items) {
    const source = await decodeRecording(ctx, item.blob)
    const start = Math.min(Math.max(0, item.start), source.duration)
    const end = Math.min(source.duration, Math.max(start + MIN_SELECTION, item.end))
    const playback = playbackFromTrim(
      ctx,
      source,
      start,
      end,
      clampSlots(item.slots, item.repeatCount ?? 1),
    )
    next.push({
      id: item.id,
      name: item.name?.trim() ? item.name.trim() : null,
      source,
      blob: item.blob,
      sourcePeaks: peaksFromBuffer(source, WAVE_BUCKETS),
      sourceDuration: source.duration,
      start,
      end,
      ...playback,
      volume: item.volume,
      muted: item.muted,
      looped: Boolean(item.looped),
    })
  }
  return next
}
