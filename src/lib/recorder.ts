export type RecordError = 'unsupported' | 'denied' | 'missing' | 'failed'

export const MIN_SELECTION = 0.2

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
