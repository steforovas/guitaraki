import {
  AudioBufferSource,
  BufferTarget,
  Mp4OutputFormat,
  Output,
  Quality,
  WebMOutputFormat,
  canEncodeAudio,
} from 'mediabunny'

const QUALITY = new Quality({ bitrate: 96_000 })

export type EncodedTrack = {
  blob: Blob
  ext: string
  mime: string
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
  if (await canEncodeAudio('opus')) {
    return encodeWith(buffer, 'opus', new WebMOutputFormat(), 'audio/webm')
  }

  await ensureAacEncoder()
  if (await canEncodeAudio('aac')) {
    return encodeWith(buffer, 'aac', new Mp4OutputFormat(), 'audio/mp4')
  }

  throw new Error('encode unavailable')
}
