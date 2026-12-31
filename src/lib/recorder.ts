export type RecordError = 'unsupported' | 'denied' | 'missing' | 'failed'

export const MIN_SELECTION = 0.2

// keep the raw mic signal so browser processing does not duck the first notes
export const MIC_AUDIO: MediaTrackConstraints = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
}

const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']

export function isRecordingSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices) && typeof MediaRecorder !== 'undefined'
}

export function pickRecorderMimeType() {
  if (typeof MediaRecorder === 'undefined') return ''
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) ?? ''
}

export function peakFromAnalyser(analyser: AnalyserNode, samples: Float32Array<ArrayBuffer>) {
  analyser.getFloatTimeDomainData(samples)
  let peak = 0
  for (let i = 0; i < samples.length; i += 1) {
    const value = Math.abs(samples[i] ?? 0)
    if (value > peak) peak = value
  }
  return peak
}

export function sliceBuffer(ctx: AudioContext, buffer: AudioBuffer, start: number, end: number) {
  const rate = buffer.sampleRate
  const from = Math.min(Math.max(0, Math.floor(start * rate)), Math.max(0, buffer.length - 1))
  const to = Math.min(buffer.length, Math.max(from + 1, Math.ceil(end * rate)))
  const length = to - from
  const sliced = ctx.createBuffer(buffer.numberOfChannels, length, rate)

  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    sliced.getChannelData(channel).set(buffer.getChannelData(channel).subarray(from, to))
  }

  return sliced
}

export function clampRepeatCount(value: number | undefined) {
  if (!Number.isFinite(value) || value == null || value < 1) return 1
  return Math.floor(value)
}

export function filledSlots(count: number | undefined) {
  return Array.from({ length: clampRepeatCount(count) }, () => true)
}

export function clampSlots(slots: boolean[] | null | undefined, fallbackCount = 1) {
  if (!slots || slots.length === 0) return filledSlots(fallbackCount)
  return slots.map((filled, index) => (index === 0 ? true : Boolean(filled)))
}

export function arrangeBuffer(ctx: AudioContext, buffer: AudioBuffer, slots: boolean[]) {
  const boxes = clampSlots(slots)
  if (boxes.length === 1 && boxes[0]) return buffer

  const arranged = ctx.createBuffer(
    buffer.numberOfChannels,
    buffer.length * boxes.length,
    buffer.sampleRate,
  )
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const source = buffer.getChannelData(channel)
    const dest = arranged.getChannelData(channel)
    for (let copy = 0; copy < boxes.length; copy += 1) {
      if (!boxes[copy]) continue
      dest.set(source, copy * buffer.length)
    }
  }

  return arranged
}

export function repeatBuffer(ctx: AudioContext, buffer: AudioBuffer, count: number) {
  return arrangeBuffer(ctx, buffer, filledSlots(count))
}

export function peaksFromBuffer(buffer: AudioBuffer, buckets: number) {
  const channel = buffer.getChannelData(0)
  const count = Math.max(1, buckets)
  const peaks = new Float32Array(count)
  const size = Math.max(1, Math.floor(channel.length / count))

  for (let i = 0; i < count; i += 1) {
    const start = i * size
    const end = i === count - 1 ? channel.length : Math.min(channel.length, start + size)
    let peak = 0
    for (let j = start; j < end; j += 1) {
      const value = Math.abs(channel[j] ?? 0)
      if (value > peak) peak = value
    }
    peaks[i] = peak
  }

  return peaks
}

export async function decodeRecording(ctx: AudioContext, blob: Blob) {
  const data = await blob.arrayBuffer()
  return ctx.decodeAudioData(data.slice(0))
}

export function mapRecordError(error: unknown): RecordError {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') return 'denied'
    if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') return 'missing'
  }
  return 'failed'
}

export function clampSelection(start: number, end: number, duration: number, which: 'start' | 'end') {
  const min = Math.min(MIN_SELECTION, Math.max(0, duration))

  if (which === 'start') {
    const nextStart = Math.min(Math.max(0, start), Math.max(0, end - min))
    return { start: nextStart, end }
  }

  const nextEnd = Math.max(Math.min(duration, end), Math.min(duration, start + min))
  return { start, end: nextEnd }
}

export function stopStream(stream: MediaStream | null) {
  if (!stream) return
  for (const track of stream.getTracks()) track.stop()
}

export type MixTrack = {
  buffer: AudioBuffer
  volume: number
  muted: boolean
}

export async function mixTracks(tracks: MixTrack[]) {
  const playable = tracks.filter((track) => !track.muted)
  if (playable.length === 0) return null

  const sampleRate = playable[0]?.buffer.sampleRate ?? 44100
  const channels = Math.max(1, ...playable.map((track) => track.buffer.numberOfChannels))
  const duration = Math.max(...playable.map((track) => track.buffer.duration), 0)
  const length = Math.max(1, Math.ceil(duration * sampleRate))
  const ctx = new OfflineAudioContext(channels, length, sampleRate)

  for (const track of playable) {
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = track.buffer
    gain.gain.value = track.volume
    source.connect(gain)
    gain.connect(ctx.destination)
    source.start(0)
  }

  return ctx.startRendering()
}

export function encodeWav(buffer: AudioBuffer) {
  const channels = buffer.numberOfChannels
  const sampleRate = buffer.sampleRate
  const frames = buffer.length
  const bytesPerSample = 2
  const dataSize = frames * channels * bytesPerSample
  const view = new DataView(new ArrayBuffer(44 + dataSize))

  writeAscii(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeAscii(view, 8, 'WAVE')
  writeAscii(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * channels * bytesPerSample, true)
  view.setUint16(32, channels * bytesPerSample, true)
  view.setUint16(34, 16, true)
  writeAscii(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  const channelData = Array.from({ length: channels }, (_, channel) => buffer.getChannelData(channel))
  let offset = 44
  for (let i = 0; i < frames; i += 1) {
    for (let channel = 0; channel < channels; channel += 1) {
      const sample = Math.max(-1, Math.min(1, channelData[channel]?.[i] ?? 0))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([view], { type: 'audio/wav' })
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function writeAscii(view: DataView, offset: number, value: string) {
  for (let i = 0; i < value.length; i += 1) {
    view.setUint8(offset + i, value.charCodeAt(i))
  }
}
