const FADE_SEC = 0.05

export function pluckBuffer(ctx: AudioContext, freq: number, duration: number) {
  const sampleRate = ctx.sampleRate
  const length = Math.max(1, Math.ceil(sampleRate * duration))
  const buffer = ctx.createBuffer(1, length, sampleRate)
  const data = buffer.getChannelData(0)

  // averaging filter delay is compensated so the pluck stays in tune
  const needed = Math.max(2, sampleRate / freq + 0.5)
  const delayLen = Math.max(2, Math.floor(needed))
  const frac = needed - delayLen
  const delay = new Float32Array(delayLen)
  for (let i = 0; i < delayLen; i += 1) {
    delay[i] = Math.random() * 2 - 1
  }

  const decay = freq < 140 ? 0.9968 : freq < 220 ? 0.9954 : 0.9938
  const brightness = freq < 140 ? 0.26 : freq < 220 ? 0.36 : 0.48
  const allpass = (1 - frac) / (1 + frac)
  let index = 0
  let apX = 0
  let apY = 0
  let lp = 0
  let peak = 0.0001

  for (let i = 0; i < length; i += 1) {
    const current = delay[index] ?? 0
    const filtered = decay * 0.5 * (current + (delay[(index + 1) % delayLen] ?? 0))
    const tuned = allpass * filtered + apX - allpass * apY
    apX = filtered
    apY = tuned
    delay[index] = tuned
    index = (index + 1) % delayLen

    lp += brightness * (current - lp)
    data[i] = lp
    peak = Math.max(peak, Math.abs(lp))
  }

  const fade = Math.min(length, Math.ceil(sampleRate * FADE_SEC))
  const scale = 0.4 / peak
  for (let i = 0; i < length; i += 1) {
    const fromStart = i < 24 ? i / 24 : 1
    const fromEnd = i > length - fade ? (length - i) / fade : 1
    data[i] = (data[i] ?? 0) * scale * fromStart * fromEnd
  }

  return buffer
}
