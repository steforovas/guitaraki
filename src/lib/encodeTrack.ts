import {
  AudioBufferSource,
  BufferTarget,
  Mp4OutputFormat,
  Output,
  Quality,
  WebMOutputFormat,
  canEncodeAudio,
} from 'mediabunny'

const QUALITY = new Quality({ bitrate: 64_000 })

export type EncodedTrack = {
  blob: Blob
  ext: string
  mime: string
}

function toMono(buffer: AudioBuffer) {
  if (buffer.numberOfChannels <= 1) return buffer

  const mono = new AudioBuffer({
    length: buffer.length,
    numberOfChannels: 1,
    sampleRate: buffer.sampleRate,
  })
  const mixed = mono.getChannelData(0)
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index))

  for (let i = 0; i < buffer.length; i += 1) {
    let sum = 0
    for (const channel of channels) sum += channel[i] ?? 0
    mixed[i] = sum / channels.length
  }

  return mono
}

async function encodeWith(
  buffer: AudioBuffer,
  codec: 'opus' | 'aac',
  format: WebMOutputFormat | Mp4OutputFormat,
  mime: string,
): Promise<EncodedTrack> {
  const output = new Output({
    format,
    target: new BufferTarget(),
  })
  const source = new AudioBufferSource({
    codec,
    quality: QUALITY,
  })
  output.addAudioTrack(source)
  await output.start()
  await source.add(buffer)
  await output.finalize()

  const data = output.target.buffer
  if (!data) throw new Error('encode failed')

  return {
    blob: new Blob([data], { type: mime }),
    ext: format.fileExtension,
    mime,
  }
}

async function ensureAacEncoder() {
  if (await canEncodeAudio('aac')) return
  const { registerAacEncoder } = await import('@mediabunny/aac-encoder')
  registerAacEncoder()
}

export async function encodeTrackAudio(buffer: AudioBuffer): Promise<EncodedTrack> {
  const mono = toMono(buffer)

  if (await canEncodeAudio('opus')) {
    return encodeWith(mono, 'opus', new WebMOutputFormat(), 'audio/webm')
  }

  await ensureAacEncoder()
  if (await canEncodeAudio('aac')) {
    return encodeWith(mono, 'aac', new Mp4OutputFormat(), 'audio/mp4')
  }

  throw new Error('encode unavailable')
}

export function encodedFromBlob(blob: Blob): EncodedTrack {
  const mime = blob.type || 'audio/webm'
  if (mime.includes('mp4') || mime.includes('aac')) {
    return { blob, ext: '.mp4', mime }
  }
  return { blob, ext: '.webm', mime }
}
