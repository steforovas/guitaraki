export const WAVE_BUCKETS = 640
export const GUIDE_BPM = 80
export const GUIDE_BEATS = 4

export type LoopVisualTrack = {
  start: number
  end: number
  duration: number
  slots: boolean[]
  peaks: Float32Array
}

export function tilePatternPeaks(patternPeaks: Float32Array, patternDuration: number, visualDuration: number) {
  const peaks = new Float32Array(WAVE_BUCKETS)
  if (patternPeaks.length === 0 || patternDuration <= 0 || visualDuration <= 0) return peaks

  for (let i = 0; i < WAVE_BUCKETS; i += 1) {
    const time = ((i + 0.5) / WAVE_BUCKETS) * visualDuration
    const patternTime = time % patternDuration
    const src = Math.min(
      patternPeaks.length - 1,
      Math.floor((patternTime / patternDuration) * patternPeaks.length),
    )
    peaks[i] = patternPeaks[src] ?? 0
  }

  return peaks
}

export function peaksWithoutRepeats(peaks: Float32Array, firstSlotDuration: number, visualDuration: number) {
  if (peaks.length === 0 || visualDuration <= 0 || firstSlotDuration <= 0) return peaks
  if (firstSlotDuration >= visualDuration - 1e-6) return peaks
  const next = new Float32Array(peaks.length)
  const keep = Math.max(1, Math.round((firstSlotDuration / visualDuration) * peaks.length))
  next.set(peaks.subarray(0, Math.min(keep, peaks.length)))
  return next
}

export function liveLoopVisual(track: LoopVisualTrack, timeline: number) {
  const loopDuration = Math.max(0, track.end - track.start)
  if (loopDuration <= 0) {
    return {
      loopDuration: track.duration / Math.max(1, track.slots.length),
      duration: track.duration,
      slots: track.slots,
      peaks: track.peaks,
    }
  }

  const patternDuration = loopDuration * track.slots.length
  const duration = Math.max(timeline, patternDuration)
  const repeats = Math.max(1, Math.ceil(duration / patternDuration - 1e-6))
  const slots = Array.from({ length: track.slots.length * repeats }, (_, index) => {
    return track.slots[index % track.slots.length] ?? true
  })
  return {
    loopDuration,
    duration,
    slots,
    peaks: tilePatternPeaks(track.peaks, patternDuration, duration),
  }
}

export function guideMarks(timelineDuration: number) {
  const beatSec = 60 / GUIDE_BPM
  const marks: { n: number; ratio: number }[] = []
  if (timelineDuration <= 0) return marks

  for (let i = 0; i * beatSec <= timelineDuration + 0.0001; i += 1) {
    marks.push({
      n: i + 1,
      ratio: Math.min(1, (i * beatSec) / timelineDuration),
    })
  }

  return marks
}

export function timeFromClientX(wrap: HTMLElement | null, clientX: number, duration: number) {
  if (!wrap || duration <= 0) return 0
  const rect = wrap.getBoundingClientRect()
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
  return ratio * duration
}

export function timeFromLaneX(
  wrap: HTMLElement | null,
  clientX: number,
  duration: number,
  timelineDuration: number,
) {
  if (!wrap || duration <= 0) return 0
  const rect = wrap.getBoundingClientRect()
  const contentRatio = timelineDuration > 0 ? Math.min(1, duration / timelineDuration) : 1
  const contentWidth = rect.width * contentRatio
  if (contentWidth <= 0) return 0
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / contentWidth))
  return ratio * duration
}

export function drawWaveform(
  canvas: HTMLCanvasElement,
  peaks: Float32Array,
  options: {
    startRatio: number
    endRatio: number
    playheadRatio: number | null
    dimOutside: boolean
    contentRatio: number
  },
) {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (width === 0 || height === 0) return

  const dpr = window.devicePixelRatio || 1
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const mid = height / 2
  if (peaks.length === 0) {
    ctx.strokeStyle = '#e4e2dc'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, mid)
    ctx.lineTo(width, mid)
    ctx.stroke()
    return
  }

  const contentWidth = width * Math.min(1, Math.max(0, options.contentRatio))
  const startX = options.startRatio * contentWidth
  const endX = options.endRatio * contentWidth
  const barWidth = Math.max(1.2, (contentWidth / peaks.length) * 0.72)

  for (let i = 0; i < peaks.length; i += 1) {
    const peak = peaks[i] ?? 0
    if (peak <= 0) continue
    const x = (i / peaks.length) * contentWidth
    const amp = Math.max(1.5, peak * (height * 0.82))
    const inside = !options.dimOutside || (x + barWidth >= startX && x <= endX)
    ctx.fillStyle = inside ? '#1a1816' : 'rgba(26, 24, 22, 0.22)'
    ctx.fillRect(x, mid - amp / 2, barWidth, amp)
  }

  if (options.dimOutside) {
    ctx.fillStyle = 'rgba(217, 160, 90, 0.16)'
    ctx.fillRect(startX, 0, Math.max(0, endX - startX), height)
  }

  if (options.playheadRatio === null) return
  const playX = options.playheadRatio * width
  ctx.strokeStyle = '#8f6a4f'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(playX, 0)
  ctx.lineTo(playX, height)
  ctx.stroke()
}
