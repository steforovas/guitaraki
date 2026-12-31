import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { track } from '@vercel/analytics'
import { Link, useBeforeUnload, useBlocker, useLocation, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'
import { useLocale } from '../../i18n/locale'
import { rememberReturnPath } from '../../lib/authReturn'
import {
  clearCreateHandoff,
  clearCreateStash,
  deleteCreateProject,
  deleteCreateTrack,
  hasCreateHandoff,
  loadCreateProject,
  markCreateHandoff,
  readCreateStash,
  isProjectLimitError,
  saveCreateNames,
  saveCreateNotes,
  saveCreateProject,
  stashCreateSession,
  stashFromTracks,
} from '../../lib/createProjects'
import { DeleteProjectDialog, ProjectMenu } from './ProjectMenu'
import { formatTime } from '../../lib/format'
import {
  arrangeBuffer,
  clampRepeatCount,
  clampSelection,
  clampSlots,
  decodeRecording,
  downloadBlob,
  encodeWav,
  filledSlots,
  isRecordingSupported,
  mapRecordError,
  MIC_AUDIO,
  mixTracks,
  peakFromAnalyser,
  peaksFromBuffer,
  pickRecorderMimeType,
  sliceBuffer,
  stopStream,
  type RecordError,
} from '../../lib/recorder'
import {
  BackIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  EmptyFrameIcon,
  LoopIcon,
  MoreIcon,
  MuteIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RecordIcon,
  RevertIcon,
  SkipStartIcon,
  StopIcon,
} from '../icons'

type Phase = 'idle' | 'recording' | 'decoding' | 'review'
type Handle = 'start' | 'end'

type SessionTrack = {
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

type TrackVoice = {
  id: string
  source: AudioBufferSourceNode
  gain: GainNode
}

const WAVE_BUCKETS = 640
const ANALYSER_SIZE = 2048
const GUIDE_BPM = 80
const GUIDE_BEATS = 4

function mixFingerprint(tracks: SessionTrack[]) {
  return tracks
    .map(
      (track) =>
        `${track.id}:${track.start}:${track.end}:${track.volume}:${track.muted}:${track.slots.map((filled) => (filled ? 1 : 0)).join('')}:${track.looped ? 1 : 0}`,
    )
    .join('|')
}

function playbackFromTrim(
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

function loopCopiesToCover(loopDuration: number, timeline: number, current: number) {
  if (loopDuration <= 0) return clampRepeatCount(current)
  // only whole copies that stay inside the mix
  const needed = Math.max(1, Math.floor((timeline + 1e-6) / loopDuration))
  return Math.max(clampRepeatCount(current), needed)
}

function fillLoopedTracks(ctx: AudioContext, tracks: SessionTrack[]) {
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

function tilePatternPeaks(patternPeaks: Float32Array, patternDuration: number, visualDuration: number) {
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

function peaksWithoutRepeats(peaks: Float32Array, firstSlotDuration: number, visualDuration: number) {
  if (peaks.length === 0 || visualDuration <= 0 || firstSlotDuration <= 0) return peaks
  if (firstSlotDuration >= visualDuration - 1e-6) return peaks
  const next = new Float32Array(peaks.length)
  const keep = Math.max(1, Math.round((firstSlotDuration / visualDuration) * peaks.length))
  next.set(peaks.subarray(0, Math.min(keep, peaks.length)))
  return next
}

function liveLoopVisual(track: SessionTrack, timeline: number) {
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

function nameFingerprint(tracks: SessionTrack[]) {
  return tracks.map((track) => `${track.id}:${track.name ?? ''}`).join('|')
}

function dropTrackFingerprint(fingerprint: string, trackId: string) {
  if (!fingerprint) return fingerprint
  return fingerprint
    .split('|')
    .filter((part) => part && !part.startsWith(`${trackId}:`))
    .join('|')
}

function trackDisplayName(track: SessionTrack, index: number, fallback: string) {
  const custom = track.name?.trim()
  if (custom) return custom
  return fallback.replace('{n}', String(index + 1))
}

let heldHistory: { projectId: string; stack: SessionTrack[][] } | null = null

function peekHeldHistory(projectId: string | undefined) {
  if (!projectId || heldHistory?.projectId !== projectId) return null
  return heldHistory.stack
}

async function sessionTracksFromAudio(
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
    const end = Math.min(source.duration, Math.max(start + 0.2, item.end))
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

export function CreateBackingView() {
  const { t } = useLocale()
  const { user, loading: authLoading } = useAuth()
  const { id: routeProjectId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const recordMenuRef = useRef<HTMLDivElement>(null)

  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<RecordError | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [duration, setDuration] = useState(0)
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [reviewLoop, setReviewLoop] = useState(true)
  const [playhead, setPlayhead] = useState(0)
  const [peaks, setPeaks] = useState<Float32Array>(() => new Float32Array(0))
  const [tracks, setTracks] = useState<SessionTrack[]>([])
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null)
  const [editStart, setEditStart] = useState(0)
  const [editEnd, setEditEnd] = useState(0)
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null)
  const [playingAll, setPlayingAll] = useState(false)
  const [mixLoop, setMixLoop] = useState(false)
  const [mixTime, setMixTime] = useState(0)
  const [mixCued, setMixCued] = useState(false)
  const [projectId, setProjectId] = useState<string | null>(routeProjectId ?? null)
  const [projectTitle, setProjectTitle] = useState<string | null>(null)
  const [savedTitle, setSavedTitle] = useState<string | null>(null)
  const [projectNotes, setProjectNotes] = useState('')
  const [savedNotes, setSavedNotes] = useState('')
  const [notesDraft, setNotesDraft] = useState('')
  const [notesOpen, setNotesOpen] = useState(false)
  const [notesEditing, setNotesEditing] = useState(false)
  const [notesReady, setNotesReady] = useState(false)
  const [savedMixFingerprint, setSavedMixFingerprint] = useState('')
  const [savedNameFingerprint, setSavedNameFingerprint] = useState('')
  const [saving, setSaving] = useState(false)
  const [blockingSave, setBlockingSave] = useState(false)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const [saveNoticeAt, setSaveNoticeAt] = useState(0)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [titleOpen, setTitleOpen] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const [limitOpen, setLimitOpen] = useState(false)
  const [loadingProject, setLoadingProject] = useState(Boolean(routeProjectId))
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [recordMenuOpen, setRecordMenuOpen] = useState(false)
  const [recordMuted, setRecordMuted] = useState(false)
  const [trackMenuId, setTrackMenuId] = useState<string | null>(null)
  const [addSlotTrackId, setAddSlotTrackId] = useState<string | null>(null)
  const [historyLength, setHistoryLength] = useState(() => peekHeldHistory(routeProjectId)?.length ?? 0)

  const [loadError, setLoadError] = useState<string | null>(null)

  const peaksRef = useRef<number[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const ctxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const samplesRef = useRef<Float32Array<ArrayBuffer> | null>(null)
  const bufferRef = useRef<AudioBuffer | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const trackVoicesRef = useRef<TrackVoice[]>([])
  const rafRef = useRef<number | null>(null)
  const startedAtRef = useRef(0)
  const startRef = useRef(0)
  const endRef = useRef(0)
  const durationRef = useRef(0)
  const playStartedAtRef = useRef(0)
  const playOffsetRef = useRef(0)
  const playheadRef = useRef(0)
  const mixTimeRef = useRef(0)
  const mixCuedRef = useRef(false)
  const mixLoopRef = useRef(false)
  const reviewLoopRef = useRef(true)
  const mixOffsetRef = useRef(0)
  const dragRef = useRef<Handle | null>(null)
  const mountedRef = useRef(true)
  const drawRef = useRef<() => void>(() => {})
  const tracksRef = useRef(tracks)
  const editingTrackIdRef = useRef<string | null>(null)
  const editStartRef = useRef(0)
  const editEndRef = useRef(0)
  const playAllRemainingRef = useRef(0)
  const playGenRef = useRef(0)
  const mixRafRef = useRef<number | null>(null)
  const mixDurationRef = useRef(0)
  const phaseRef = useRef(phase)
  const overdubMutedRef = useRef(false)
  const recordMutedRef = useRef(false)
  const recordMuteSnapshotRef = useRef<Map<string, boolean> | null>(null)
  const startRecordingRef = useRef<(monitor?: boolean) => Promise<void>>(async () => {})
  const stopRecordingRef = useRef<() => void>(() => {})
  const startPlayAllRef = useRef<(offset: number) => Promise<void>>(async () => {})
  const startTrackPlayRef = useRef<(track: SessionTrack, offset: number) => Promise<void>>(async () => {})
  const startPreviewRef = useRef<(offset: number) => Promise<void>>(async () => {})
  const togglePlayRef = useRef<() => Promise<void>>(async () => {})
  const togglePlayAllRef = useRef<() => Promise<void>>(async () => {})
  const leaveOpenRef = useRef(false)
  const skipBlockRef = useRef(false)
  const loadedProjectRef = useRef<string | null>(null)
  const historyRef = useRef<SessionTrack[][]>(peekHeldHistory(routeProjectId) ?? [])

  const hasUnsaved =
    (tracks.length > 0 &&
      (mixFingerprint(tracks) !== savedMixFingerprint || nameFingerprint(tracks) !== savedNameFingerprint)) ||
    projectTitle !== savedTitle ||
    projectNotes !== savedNotes ||
    phase !== 'idle'

  useEffect(() => {
    skipBlockRef.current = false
  }, [location.pathname, savedMixFingerprint, savedNameFingerprint, savedTitle])
  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) => {
        if (skipBlockRef.current) return false
        return hasUnsaved && currentLocation.pathname !== nextLocation.pathname
      },
      [hasUnsaved],
    ),
  )

  useBeforeUnload(
    useCallback(
      (event) => {
        if (!hasUnsaved) return
        event.preventDefault()
      },
      [hasUnsaved],
    ),
  )

  useEffect(() => {
    startRef.current = start
    endRef.current = end
    durationRef.current = duration
  }, [start, end, duration])

  useEffect(() => {
    if (!saveNotice) return
    const timeout = window.setTimeout(() => setSaveNotice(null), 2500)
    return () => window.clearTimeout(timeout)
  }, [saveNotice, saveNoticeAt])

  useEffect(() => {
    tracksRef.current = tracks
  }, [tracks])

  useEffect(() => {
    recordMutedRef.current = recordMuted
  }, [recordMuted])

  useEffect(() => {
    if (authLoading) return

    let cancelled = false

    async function restore() {
      if (routeProjectId) {
        if (!user) {
          rememberReturnPath(location.pathname)
          skipBlockRef.current = true
          navigate('/login', { replace: true, state: { from: location.pathname } })
          return
        }
        if (loadedProjectRef.current === routeProjectId) {
          setLoadingProject(false)
          return
        }

        setLoadingProject(true)
        setLoadError(null)
        const loaded = await loadCreateProject(routeProjectId)
        if (cancelled) return
        if (!loaded) {
          setLoadError(t.loadFailed)
          setLoadingProject(false)
          return
        }

        const ctx = ctxRef.current ?? new AudioContext()
        ctxRef.current = ctx
        const next = await sessionTracksFromAudio(
          ctx,
          loaded.tracks.map((track) => ({
            id: track.id,
            name: track.name,
            blob: track.blob,
            start: track.start,
            end: track.end,
            volume: track.volume,
            muted: track.muted,
            repeatCount: track.repeatCount,
            slots: track.slots,
            looped: track.looped,
          })),
        )
        if (cancelled) return
        loadedProjectRef.current = loaded.id
        setProjectId(loaded.id)
        setProjectTitle(loaded.title)
        setSavedTitle(loaded.title)
        setProjectNotes(loaded.notes)
        setSavedNotes(loaded.notes)
        setTracks(next)
        if (peekHeldHistory(loaded.id)) {
          heldHistory = null
        } else {
          historyRef.current = []
          setHistoryLength(0)
        }
        if (next.length > 0) setNotesReady(true)
        setSavedMixFingerprint(mixFingerprint(next))
        setSavedNameFingerprint(nameFingerprint(next))
        setLoadingProject(false)
        return
      }

      if (!hasCreateHandoff()) {
        void clearCreateStash()
        return
      }

      const stash = await readCreateStash()
      if (cancelled) return
      if (!stash?.tracks.length) {
        clearCreateHandoff()
        return
      }
      const ctx = ctxRef.current ?? new AudioContext()
      ctxRef.current = ctx
      const next = await sessionTracksFromAudio(
        ctx,
        stash.tracks.map((track) => ({
          id: track.id,
          name: track.name ?? null,
          blob: track.blob,
          start: track.start,
          end: track.end,
          volume: track.volume,
          muted: track.muted,
          repeatCount: track.repeatCount,
          slots: track.slots,
          looped: track.looped,
        })),
      )
      if (cancelled) return
      setProjectId(stash.projectId)
      setProjectTitle(stash.title)
      setProjectNotes(stash.notes ?? '')
      setTracks(next)
      historyRef.current = []
      setHistoryLength(0)
      setNotesReady(true)
      clearCreateHandoff()
      void clearCreateStash()
    }

    void restore()
    return () => {
      cancelled = true
    }
  }, [authLoading, routeProjectId, user, location.pathname, navigate, t.loadFailed])

  useEffect(() => {
    editingTrackIdRef.current = editingTrackId
  }, [editingTrackId])

  useEffect(() => {
    editStartRef.current = editStart
    editEndRef.current = editEnd
  }, [editStart, editEnd])

  useEffect(() => {
    playheadRef.current = playhead
  }, [playhead])

  useEffect(() => {
    mixTimeRef.current = mixTime
  }, [mixTime])

  useEffect(() => {
    mixCuedRef.current = mixCued
  }, [mixCued])

  useEffect(() => {
    mixLoopRef.current = mixLoop
  }, [mixLoop])

  useEffect(() => {
    reviewLoopRef.current = reviewLoop
  }, [reviewLoop])

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    leaveOpenRef.current = blocker.state === 'blocked'
  }, [blocker.state])

  useEffect(() => {
    startRecordingRef.current = startRecording
    stopRecordingRef.current = stopRecording
    startPlayAllRef.current = startPlayAll
    startTrackPlayRef.current = startTrackPlay
    startPreviewRef.current = startPreview
    togglePlayRef.current = togglePlay
    togglePlayAllRef.current = togglePlayAll
  })

  useEffect(() => {
    for (const voice of trackVoicesRef.current) {
      const track = tracks.find((item) => item.id === voice.id)
      if (!track) continue
      voice.gain.gain.value = overdubMutedRef.current ? 0 : trackGain(track)
    }
  }, [tracks])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (mixRafRef.current !== null) window.clearInterval(mixRafRef.current)
      stopSource(sourceRef.current)
      sourceRef.current = null
      stopVoices(trackVoicesRef.current)
      trackVoicesRef.current = []
      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null
        recorder.stop()
      }
      stopStream(streamRef.current)
      void ctxRef.current?.close()
    }
  }, [])

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return

    const observer = new ResizeObserver(() => drawRef.current())
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    drawRef.current = draw
    draw()
  })

  useEffect(() => {
    if (phase !== 'recording') return

    let active = true

    const tick = () => {
      if (!active) return

      const analyser = analyserRef.current
      const samples = samplesRef.current
      if (analyser && samples) {
        peaksRef.current.push(peakFromAnalyser(analyser, samples))
        const ctx = ctxRef.current
        if (ctx) {
          const nextElapsed = Math.max(0, ctx.currentTime - startedAtRef.current)
          setElapsed(nextElapsed)
          if (tracksRef.current.length > 0) {
            mixTimeRef.current = nextElapsed
            mixCuedRef.current = true
            setMixTime(nextElapsed)
            setMixCued(true)
          }
        }
        drawRef.current()
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      active = false
      stopLiveLoop()
    }
  }, [phase])

  useEffect(() => {
    if (!playingAll && playingTrackId === null) return

    let active = true

    const tick = () => {
      if (!active) return

      const ctx = ctxRef.current
      if (!ctx) return
      if (phaseRef.current === 'recording') return

      const next = Math.min(
        mixOffsetRef.current + Math.max(0, ctx.currentTime - playStartedAtRef.current),
        mixDurationRef.current,
      )
      mixTimeRef.current = next
      setMixTime(next)
    }

    tick()
    mixRafRef.current = window.setInterval(tick, 50)
    return () => {
      active = false
      stopMixLoop()
    }
  }, [playingAll, playingTrackId])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const isSpace = event.code === 'Space' || event.key === ' '
      const isEnter = event.key === 'Enter'
      if (!isSpace && !isEnter) return
      if (event.repeat) return
      if (leaveOpenRef.current) return

      const target = event.target
      if (target instanceof HTMLElement) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return
        if (isEnter && target.closest('button, a, [role="menuitem"], [role="menuitemcheckbox"]')) return
      }

      if (isSpace && phaseRef.current === 'review') {
        event.preventDefault()
        void togglePlayRef.current()
        return
      }
      if (isSpace && phaseRef.current === 'idle' && tracksRef.current.length > 0) {
        event.preventDefault()
        void togglePlayAllRef.current()
        return
      }

      if (phaseRef.current === 'idle') {
        event.preventDefault()
        void startRecordingRef.current(!(tracksRef.current.length > 0 && recordMutedRef.current))
        return
      }
      if (phaseRef.current !== 'recording') return
      event.preventDefault()
      stopRecordingRef.current()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!recordMenuOpen) return

    function onPointer(event: PointerEvent) {
      if (recordMenuRef.current?.contains(event.target as Node)) return
      setRecordMenuOpen(false)
    }

    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setRecordMenuOpen(false)
    }

    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [recordMenuOpen])

  useEffect(() => {
    if (!trackMenuId) return

    function onPointer(event: PointerEvent) {
      const target = event.target
      if (target instanceof Element && target.closest('[data-track-menu]')) return
      setTrackMenuId(null)
    }

    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setTrackMenuId(null)
    }

    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [trackMenuId])

  useEffect(() => {
    if (!addSlotTrackId) return

    function onPointer(event: PointerEvent) {
      const target = event.target
      if (target instanceof Element && target.closest('[data-add-slot]')) return
      setAddSlotTrackId(null)
    }

    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setAddSlotTrackId(null)
    }

    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [addSlotTrackId])

  function ensureContext() {
    const ctx = ctxRef.current ?? new AudioContext()
    ctxRef.current = ctx
    return ctx
  }

  function stopLiveLoop() {
    if (rafRef.current === null) return
    cancelAnimationFrame(rafRef.current)
    rafRef.current = null
  }

  function stopMixLoop() {
    if (mixRafRef.current === null) return
    window.clearInterval(mixRafRef.current)
    mixRafRef.current = null
  }

  function haltVoices() {
    playGenRef.current += 1
    stopVoices(trackVoicesRef.current)
    trackVoicesRef.current = []
    playAllRemainingRef.current = 0
  }

  function stopPreview() {
    stopSource(sourceRef.current)
    sourceRef.current = null
    setPlaying(false)
  }

  function stopTrackPlayback(resetPlayhead = true) {
    haltVoices()
    setPlayingTrackId(null)
    setPlayingAll(false)
    if (!resetPlayhead) return
    mixOffsetRef.current = 0
    mixTimeRef.current = 0
    mixCuedRef.current = false
    setMixTime(0)
    setMixCued(false)
  }

  function pauseTrackPlayback() {
    stopMixLoop()
    stopTrackPlayback(false)
  }

  function stopAllPlayback() {
    stopLiveLoop()
    stopMixLoop()
    stopPreview()
    stopTrackPlayback()
  }

  function cloneTracks(current: SessionTrack[]) {
    return current.map((track) => ({ ...track, slots: [...track.slots] }))
  }

  function pushHistory() {
    historyRef.current = [...historyRef.current, cloneTracks(tracksRef.current)]
    setHistoryLength(historyRef.current.length)
  }

  function revertLast() {
    if (historyRef.current.length === 0) return
    if (saving || deleting || phaseRef.current === 'recording' || phaseRef.current === 'decoding') return

    stopAllPlayback()
    cancelTrackEdit()
    setTrackMenuId(null)
    setAddSlotTrackId(null)

    const previous = historyRef.current[historyRef.current.length - 1]
    historyRef.current = historyRef.current.slice(0, -1)
    setHistoryLength(historyRef.current.length)

    const next = cloneTracks(previous)
    tracksRef.current = next
    setTracks(next)
    clampMixTime(next)
    if (next.length === 0) setRecordMuted(false)
    setSaveNotice(null)
  }

  function draw() {
    const canvas = canvasRef.current
    if (!canvas) return

    const livePeaks = phase === 'recording' ? Float32Array.from(peaksRef.current) : peaks
    const review = phase === 'review' && durationRef.current > 0
    drawWaveform(canvas, livePeaks, {
      startRatio: review ? startRef.current / durationRef.current : 0,
      endRatio: review ? endRef.current / durationRef.current : 1,
      playheadRatio: review ? playhead / durationRef.current : null,
      dimOutside: review,
      contentRatio: 1,
    })
  }

  function tickPlay() {
    const ctx = ctxRef.current
    if (!ctx || !sourceRef.current) return

    const next = playOffsetRef.current + (ctx.currentTime - playStartedAtRef.current)
    if (next >= endRef.current) {
      if (reviewLoopRef.current) {
        void startPreviewRef.current(startRef.current)
        return
      }
      setPlayhead(endRef.current)
      playheadRef.current = endRef.current
      stopPreview()
      setPlayhead(startRef.current)
      playheadRef.current = startRef.current
      stopLiveLoop()
      return
    }

    playheadRef.current = next
    setPlayhead(next)
    rafRef.current = requestAnimationFrame(tickPlay)
  }

  function resetTake() {
    bufferRef.current = null
    peaksRef.current = []
    setPeaks(new Float32Array(0))
    setDuration(0)
    setStart(0)
    setEnd(0)
    setElapsed(0)
    setPlayhead(0)
    playheadRef.current = 0
    setPhase('idle')
  }

  function applyRecordMutes() {
    if (recordMuteSnapshotRef.current) return
    const current = tracksRef.current
    recordMuteSnapshotRef.current = new Map(current.map((track) => [track.id, track.muted]))
    const next = current.map((track) => (track.muted ? track : { ...track, muted: true }))
    tracksRef.current = next
    setTracks(next)
  }

  function restoreRecordMutes() {
    const snapshot = recordMuteSnapshotRef.current
    if (!snapshot) return
    recordMuteSnapshotRef.current = null
    setTracks((current) => {
      const next = current.map((track) => {
        const previous = snapshot.get(track.id)
        if (previous === undefined || track.muted === previous) return track
        return { ...track, muted: previous }
      })
      tracksRef.current = next
      return next
    })
  }

  async function startRecording(monitor = true) {
    if (phaseRef.current !== 'idle') return
    setRecordMenuOpen(false)
    setAddSlotTrackId(null)
    setError(null)
    cancelTrackEdit()
    if (monitor) stopAllPlayback()
    if (!monitor) {
      stopLiveLoop()
      stopMixLoop()
      stopPreview()
      stopTrackPlayback(false)
    }
    overdubMutedRef.current = false

    if (!isRecordingSupported()) {
      setError('unsupported')
      return
    }

    const overdub = tracksRef.current.length > 0

    try {
      const ctx = ensureContext()
      if (ctx.state === 'suspended') await ctx.resume()

      const stream = await navigator.mediaDevices.getUserMedia({ audio: MIC_AUDIO })
      streamRef.current = stream

      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = ANALYSER_SIZE
      source.connect(analyser)
      analyserRef.current = analyser
      samplesRef.current = new Float32Array(new ArrayBuffer(analyser.fftSize * 4))

      const mimeType = pickRecorderMimeType()
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      recorderRef.current = recorder
      chunksRef.current = []
      peaksRef.current = []
      bufferRef.current = null
      setPeaks(new Float32Array(0))
      setDuration(0)
      setStart(0)
      setEnd(0)
      setElapsed(0)
      setPlayhead(0)
      playheadRef.current = 0

      recorder.ondataavailable = (event) => {
        if (event.data.size === 0) return
        chunksRef.current.push(event.data)
      }

      recorder.onstop = () => {
        void finishRecording(recorder.mimeType)
      }

      recorder.start(200)
      startedAtRef.current = ctx.currentTime
      phaseRef.current = 'recording'
      setPhase('recording')
    } catch (caught) {
      stopStream(streamRef.current)
      streamRef.current = null
      setError(mapRecordError(caught))
      phaseRef.current = 'idle'
      setPhase('idle')
      return
    }

    if (!overdub) return
    if (!monitor) {
      applyRecordMutes()
      overdubMutedRef.current = true
      return
    }
    try {
      await startPlayAll(0)
    } catch {
      return
    }
    if (phaseRef.current === 'recording') return
    stopMixLoop()
    stopTrackPlayback()
  }

  function stopRecording() {
    const recorder = recorderRef.current
    if (!recorder || recorder.state === 'inactive') return
    stopLiveLoop()
    stopMixLoop()
    stopPreview()
    stopTrackPlayback()
    overdubMutedRef.current = false
    restoreRecordMutes()
    phaseRef.current = 'decoding'
    setPhase('decoding')
    recorder.stop()
  }

  async function finishRecording(mimeType: string) {
    stopStream(streamRef.current)
    streamRef.current = null
    analyserRef.current = null

    const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' })
    chunksRef.current = []

    if (!mountedRef.current) return

    if (blob.size === 0) {
      setPhase('idle')
      setError('failed')
      return
    }

    try {
      const ctx = ensureContext()
      const buffer = await decodeRecording(ctx, blob)
      if (!mountedRef.current) return
      const nextPeaks = peaksFromBuffer(buffer, WAVE_BUCKETS)
      bufferRef.current = buffer
      setPeaks(nextPeaks)
      setDuration(buffer.duration)
      setStart(0)
      setEnd(buffer.duration)
      setPlayhead(0)
      playheadRef.current = 0
      setElapsed(buffer.duration)
      setReviewLoop(true)
      reviewLoopRef.current = true
      setPhase('review')
    } catch {
      if (!mountedRef.current) return
      setPhase('idle')
      setError('failed')
    }
  }

  async function startPreview(offset: number) {
    const buffer = bufferRef.current
    if (!buffer) return

    const ctx = ensureContext()
    if (ctx.state === 'suspended') await ctx.resume()

    stopTrackPlayback()
    stopPreview()
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.onended = () => {
      if (sourceRef.current !== source) return
      sourceRef.current = null
      if (reviewLoopRef.current) {
        void startPreviewRef.current(startRef.current)
        return
      }
      setPlaying(false)
      setPlayhead(startRef.current)
      playheadRef.current = startRef.current
      stopLiveLoop()
    }

    const length = Math.max(0.01, endRef.current - offset)
    source.start(0, offset, length)
    sourceRef.current = source
    playOffsetRef.current = offset
    playStartedAtRef.current = ctx.currentTime
    playheadRef.current = offset
    setPlayhead(offset)
    setPlaying(true)
    rafRef.current = requestAnimationFrame(tickPlay)
  }

  async function togglePlay() {
    if (phase !== 'review') return
    if (playing) {
      stopLiveLoop()
      stopPreview()
      return
    }

    let offset = playheadRef.current
    if (offset < startRef.current || offset >= endRef.current - 0.01) offset = startRef.current
    await startPreview(offset)
  }

  async function seekReview(time: number) {
    if (phase !== 'review' || durationRef.current <= 0) return

    const next = Math.min(endRef.current, Math.max(startRef.current, time))
    playheadRef.current = next
    setPlayhead(next)
    if (!sourceRef.current) return

    stopLiveLoop()
    await startPreview(next)
  }

  function discardTake() {
    stopAllPlayback()
    resetTake()
  }

  function keepTake() {
    const buffer = bufferRef.current
    if (!buffer || phase !== 'review') return

    stopAllPlayback()
    pushHistory()
    const ctx = ensureContext()
    const playback = playbackFromTrim(ctx, buffer, startRef.current, endRef.current, filledSlots(1))
    const next: SessionTrack = {
      id: crypto.randomUUID(),
      name: null,
      source: buffer,
      sourcePeaks: peaks,
      sourceDuration: buffer.duration,
      start: startRef.current,
      end: endRef.current,
      ...playback,
      volume: 1,
      muted: false,
      looped: false,
    }
    setTracks((current) => {
      const filled = fillLoopedTracks(ctx, [...current, next])
      tracksRef.current = filled
      return filled
    })
    setNotesReady(true)
    resetTake()
  }

  function cueOffset(duration: number) {
    if (!mixCuedRef.current) return 0
    const time = mixTimeRef.current
    if (time <= 0 || time >= duration - 0.01) return 0
    return time
  }

  function clearMixCue() {
    mixOffsetRef.current = 0
    mixTimeRef.current = 0
    mixCuedRef.current = false
    setMixTime(0)
    setMixCued(false)
  }

  async function startTrackPlay(track: SessionTrack, offset: number) {
    const ctx = ensureContext()
    if (ctx.state === 'suspended') await ctx.resume()

    stopPreview()
    haltVoices()
    const gen = playGenRef.current
    const live = tracksRef.current.find((item) => item.id === track.id) ?? track
    const voice = playBuffer(
      ctx,
      live,
      () => {
        if (playGenRef.current !== gen) return
        if (!trackVoicesRef.current.some((item) => item.source === voice.source)) return
        trackVoicesRef.current = []
        if (mixLoopRef.current) {
          void startTrackPlayRef.current(live, 0)
          return
        }
        setPlayingTrackId(null)
        clearMixCue()
      },
      offset,
    )
    trackVoicesRef.current = [voice]
    mixDurationRef.current = live.duration
    mixOffsetRef.current = offset
    playStartedAtRef.current = ctx.currentTime
    mixTimeRef.current = offset
    mixCuedRef.current = true
    setMixTime(offset)
    setMixCued(true)
    setPlayingTrackId(track.id)
    setPlayingAll(false)
  }

  async function startPlayAll(offset: number) {
    const current = tracksRef.current
    if (current.length === 0) return

    const ctx = ensureContext()
    if (ctx.state === 'suspended') await ctx.resume()

    stopPreview()
    haltVoices()
    const gen = playGenRef.current

    const recording = phaseRef.current === 'recording'
    const timeline = Math.max(...current.map((track) => track.duration), 0)
    let startAt = Math.min(timeline, Math.max(0, offset))
    let playable = current.filter((track) => (recording && track.looped) || startAt < track.duration - 0.01)
    if (playable.length === 0) {
      startAt = 0
      playable = current
    }

    playAllRemainingRef.current = playable.length
    const voices = playable.map((track) =>
      playBuffer(
        ctx,
        track,
        () => {
          if (playGenRef.current !== gen) return
          playAllRemainingRef.current -= 1
          if (playAllRemainingRef.current > 0) return
          haltVoices()
          if (mixLoopRef.current && phaseRef.current !== 'recording') {
            void startPlayAllRef.current(0)
            return
          }
          setPlayingAll(false)
          if (phaseRef.current === 'recording') return
          clearMixCue()
        },
        startAt,
        overdubMutedRef.current,
        recording && track.looped ? track.buffer : undefined,
      ),
    )
    trackVoicesRef.current = voices
    mixDurationRef.current = timeline
    mixOffsetRef.current = startAt
    playStartedAtRef.current = ctx.currentTime
    mixTimeRef.current = startAt
    mixCuedRef.current = true
    setMixTime(startAt)
    setMixCued(true)
    setPlayingTrackId(null)
    setPlayingAll(true)
  }

  async function toggleTrackPlay(track: SessionTrack) {
    if (phaseRef.current === 'recording' || phaseRef.current === 'decoding') return
    if (playingTrackId === track.id) {
      pauseTrackPlayback()
      return
    }

    await startTrackPlay(track, cueOffset(track.duration))
  }

  async function togglePlayAll() {
    if (phaseRef.current === 'recording' || phaseRef.current === 'decoding') return
    if (playingAll) {
      pauseTrackPlayback()
      return
    }

    const current = tracksRef.current
    if (current.length === 0) return

    const timeline = Math.max(...current.map((track) => track.duration), 0)
    await startPlayAll(cueOffset(timeline))
  }

  async function exportMix() {
    const current = tracksRef.current
    if (current.every((track) => track.muted)) return

    const mixed = await mixTracks(current)
    if (!mixed) return
    downloadBlob(encodeWav(mixed), 'guitaraki-backing.wav')
  }

  async function persistSession(title: string) {
    if (!user) return
    const current = tracksRef.current
    if (current.length === 0) return

    stopAllPlayback()
    setSaving(true)
    setBlockingSave(true)
    setSaveError(null)
    setSaveNotice(null)
    try {
      const saved = await saveCreateProject({
        projectId,
        title,
        notes: projectNotes,
        userId: user.id,
        tracks: current,
      })
      const blobById = new Map(saved.tracks.map((track) => [track.id, track.blob]))
      const nextTracks = current.map((track) => ({ ...track, blob: blobById.get(track.id) ?? track.blob }))
      tracksRef.current = nextTracks
      setTracks(nextTracks)
      loadedProjectRef.current = saved.id
      setProjectId(saved.id)
      setProjectTitle(title)
      setSavedTitle(title)
      setSavedNotes(projectNotes)
      setSavedMixFingerprint(mixFingerprint(nextTracks))
      setSavedNameFingerprint(nameFingerprint(nextTracks))
      setSaveNotice(t.savedProject)
      setSaveNoticeAt(Date.now())
      clearCreateHandoff()
      await clearCreateStash()
      if (routeProjectId !== saved.id) {
        heldHistory = { projectId: saved.id, stack: historyRef.current }
        skipBlockRef.current = true
        navigate(`/projects/${saved.id}`, { replace: true })
      }
    } catch (error) {
      if (isProjectLimitError(error)) {
        setSaveError(t.projectLimitReached)
        setLimitOpen(true)
        return
      }
      setSaveError(t.saveFailed)
    } finally {
      setSaving(false)
      setBlockingSave(false)
    }
  }

  async function onSave() {
    if (saving || loadingProject) return
    if (phase === 'recording' || phase === 'decoding') return
    if (tracksRef.current.length === 0) return

    if (!user) {
      try {
        await stashCreateSession(await stashFromTracks(tracksRef.current, projectId, projectTitle, projectNotes))
        markCreateHandoff()
      } catch {
        setSaveError(t.saveFailed)
        return
      }
      rememberReturnPath(location.pathname)
      skipBlockRef.current = true
      navigate('/login', { state: { from: location.pathname } })
      return
    }

    if (!projectTitle) {
      setTitleDraft(t.saveTitlePlaceholder)
      setTitleOpen(true)
      return
    }

    await persistSession(projectTitle)
  }

  function startNotesEdit() {
    if (saving || deleting) return
    setNotesDraft(projectNotes)
    setNotesEditing(true)
  }

  function cancelNotesEdit() {
    setNotesDraft(projectNotes)
    setNotesEditing(false)
  }

  async function saveNotesEdit() {
    const next = notesDraft
    setProjectNotes(next)
    if (!user || !projectId) {
      setNotesEditing(false)
      return
    }
    if (next === savedNotes) {
      setNotesEditing(false)
      return
    }

    setSaving(true)
    setSaveError(null)
    setSaveNotice(null)
    try {
      await saveCreateNotes({ projectId, notes: next })
      setSavedNotes(next)
      setNotesEditing(false)
      setSaveNotice(t.savedProject)
      setSaveNoticeAt(Date.now())
    } catch {
      setSaveError(t.saveFailed)
    } finally {
      setSaving(false)
    }
  }

  async function autosaveNames(title: string | null, nextTracks: SessionTrack[]) {
    if (saving || loadingProject) return
    if (nextTracks.length === 0) return
    if (!user) return

    const nextTitle = title?.trim() || projectTitle?.trim() || t.saveTitlePlaceholder
    if (!projectId) {
      await persistSession(nextTitle)
      return
    }

    setSaving(true)
    setSaveError(null)
    setSaveNotice(null)
    try {
      await saveCreateNames({
        projectId,
        title: nextTitle,
        tracks: nextTracks.map((track) => ({ id: track.id, name: track.name })),
      })
      setProjectTitle(nextTitle)
      setSavedTitle(nextTitle)
      setSavedNameFingerprint(nameFingerprint(nextTracks))
      setSaveNotice(t.savedProject)
      setSaveNoticeAt(Date.now())
    } catch {
      setSaveError(t.saveFailed)
    } finally {
      setSaving(false)
    }
  }

  async function goToStart() {
    if (phaseRef.current === 'recording' || phaseRef.current === 'decoding') return
    const current = tracksRef.current
    if (current.length === 0) return

    mixTimeRef.current = 0
    mixCuedRef.current = true
    setMixTime(0)
    setMixCued(true)

    if (playingAll) {
      await startPlayAll(0)
      return
    }

    if (!playingTrackId) return
    const track = current.find((item) => item.id === playingTrackId)
    if (!track) return
    await startTrackPlay(track, 0)
  }

  async function seekMix(time: number) {
    if (phaseRef.current === 'recording' || phaseRef.current === 'decoding') return
    const current = tracksRef.current
    if (current.length === 0) return

    const timeline = Math.max(...current.map((track) => track.duration), 0)
    const next = Math.min(timeline, Math.max(0, time))
    mixTimeRef.current = next
    mixCuedRef.current = true
    setMixTime(next)
    setMixCued(true)

    if (playingAll) {
      await startPlayAll(next)
      return
    }

    if (!playingTrackId) return
    const track = current.find((item) => item.id === playingTrackId)
    if (!track) return
    if (next >= track.duration - 0.01) {
      pauseTrackPlayback()
      mixTimeRef.current = track.duration
      setMixTime(track.duration)
      return
    }
    await startTrackPlay(track, next)
  }

  function updateTrack(id: string, patch: Partial<Pick<SessionTrack, 'volume' | 'muted' | 'name'>>) {
    setTracks((current) => {
      const next = current.map((track) => (track.id === id ? { ...track, ...patch } : track))
      tracksRef.current = next
      return next
    })
    setSaveNotice(null)
    if (patch.name === undefined) return
    void autosaveNames(projectTitle, tracksRef.current)
  }

  function renameProject(next: string) {
    setProjectTitle(next)
    setSaveNotice(null)
    void autosaveNames(next, tracksRef.current)
  }

  async function confirmDeleteProject() {
    if (!projectId || deleting) return
    stopAllPlayback()
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteCreateProject(projectId)
      skipBlockRef.current = true
      setDeleteOpen(false)
      navigate('/practice')
    } catch {
      setDeleteError(t.deleteFailed)
      setDeleting(false)
    }
  }

  function clampMixTime(nextTracks: SessionTrack[]) {
    const timeline = Math.max(...nextTracks.map((track) => track.duration), 0)
    if (mixTimeRef.current <= timeline) return
    mixTimeRef.current = timeline
    setMixTime(timeline)
  }

  function applyTrackTrim(id: string, start: number, end: number) {
    const ctx = ensureContext()
    setTracks((current) => {
      const next = current.map((track) => {
        if (track.id !== id) return track
        return {
          ...track,
          start,
          end,
          ...playbackFromTrim(ctx, track.source, start, end, track.slots),
        }
      })
      tracksRef.current = next
      clampMixTime(next)
      return next
    })
  }

  function cancelTrackEdit() {
    if (!editingTrackIdRef.current) return
    editingTrackIdRef.current = null
    setEditingTrackId(null)
  }

  function confirmTrackEdit() {
    const id = editingTrackIdRef.current
    if (!id) return
    const track = tracksRef.current.find((item) => item.id === id)
    const start = editStartRef.current
    const end = editEndRef.current
    if (track && (track.start !== start || track.end !== end)) pushHistory()
    applyTrackTrim(id, start, end)
    editingTrackIdRef.current = null
    setEditingTrackId(null)
  }

  function startTrackEdit(track: SessionTrack) {
    stopAllPlayback()
    setTrackMenuId(null)
    setAddSlotTrackId(null)
    if (editingTrackIdRef.current === track.id) return
    cancelTrackEdit()
    editingTrackIdRef.current = track.id
    editStartRef.current = track.start
    editEndRef.current = track.end
    setEditingTrackId(track.id)
    setEditStart(track.start)
    setEditEnd(track.end)
  }

  async function deleteTrack(id: string) {
    if (saving || deleting) return
    stopAllPlayback()
    setTrackMenuId(null)
    setAddSlotTrackId(null)
    if (editingTrackIdRef.current === id) cancelTrackEdit()

    if (projectId) {
      setDeleting(true)
      setDeleteError(null)
      try {
        await deleteCreateTrack(projectId, id)
      } catch {
        setDeleteError(t.deleteTrackFailed)
        setDeleting(false)
        return
      }
      setDeleting(false)
      setSavedMixFingerprint((current) => dropTrackFingerprint(current, id))
      setSavedNameFingerprint((current) => dropTrackFingerprint(current, id))
    }

    pushHistory()
    setTracks((current) => {
      const next = current.filter((track) => track.id !== id)
      tracksRef.current = next
      clampMixTime(next)
      if (next.length === 0) setRecordMuted(false)
      return next
    })
  }

  function setTrackSlots(id: string, slots: boolean[]) {
    if (phaseRef.current === 'recording' || phaseRef.current === 'decoding') return
    stopAllPlayback()
    if (editingTrackIdRef.current === id) cancelTrackEdit()
    setAddSlotTrackId(null)
    const ctx = ensureContext()
    const nextSlots = clampSlots(slots)
    const currentTrack = tracksRef.current.find((track) => track.id === id)
    if (
      currentTrack &&
      currentTrack.slots.length === nextSlots.length &&
      currentTrack.slots.every((filled, index) => filled === nextSlots[index])
    ) {
      return
    }
    pushHistory()
    setTracks((current) => {
      const next = current.map((track) => {
        if (track.id !== id) return track
        return {
          ...track,
          ...playbackFromTrim(ctx, track.source, track.start, track.end, nextSlots),
        }
      })
      tracksRef.current = next
      clampMixTime(next)
      return next
    })
    setSaveNotice(null)
  }

  function appendTrackSlot(id: string, filled: boolean) {
    const track = tracksRef.current.find((item) => item.id === id)
    if (!track) return
    setTrackSlots(id, [...track.slots, filled])
  }

  function setTrackSlotFilled(id: string, index: number, filled: boolean) {
    if (index <= 0) return
    const track = tracksRef.current.find((item) => item.id === id)
    if (!track || index >= track.slots.length) return
    setTrackSlots(
      id,
      track.slots.map((slot, slotIndex) => (slotIndex === index ? filled : slot)),
    )
  }

  function removeTrackSlot(id: string, index: number) {
    if (index <= 0) return
    const track = tracksRef.current.find((item) => item.id === id)
    if (!track || index >= track.slots.length) return
    setTrackSlots(
      id,
      track.slots.filter((_, slotIndex) => slotIndex !== index),
    )
  }

  function toggleTrackLoop(id: string) {
    if (phaseRef.current === 'recording' || phaseRef.current === 'decoding') return
    stopAllPlayback()
    if (editingTrackIdRef.current === id) cancelTrackEdit()
    setTracks((current) => {
      const next = current.map((track) => (track.id === id ? { ...track, looped: !track.looped } : track))
      tracksRef.current = next
      return next
    })
    setSaveNotice(null)
  }

  function moveTrackHandle(handle: Handle, time: number) {
    const track = tracksRef.current.find((item) => item.id === editingTrackIdRef.current)
    if (!track) return
    const next = clampSelection(
      handle === 'start' ? time : editStartRef.current,
      handle === 'end' ? time : editEndRef.current,
      track.sourceDuration,
      handle,
    )
    editStartRef.current = next.start
    editEndRef.current = next.end
    setEditStart(next.start)
    setEditEnd(next.end)
  }

  function timeFromClientX(clientX: number) {
    const wrap = wrapRef.current
    if (!wrap || durationRef.current <= 0) return 0
    const rect = wrap.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    return ratio * durationRef.current
  }

  function moveHandle(handle: Handle, time: number) {
    const next = clampSelection(
      handle === 'start' ? time : startRef.current,
      handle === 'end' ? time : endRef.current,
      durationRef.current,
      handle,
    )
    setStart(next.start)
    setEnd(next.end)
    startRef.current = next.start
    endRef.current = next.end
    const play = Math.min(next.end, Math.max(next.start, playheadRef.current))
    playheadRef.current = play
    setPlayhead(play)
  }

  function onWavePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    if (phase === 'idle') {
      if ((event.target as HTMLElement).closest('button')) return
      void startRecording(!(tracks.length > 0 && recordMuted))
      return
    }
    if (phase === 'recording') {
      stopRecording()
      return
    }
    if (phase !== 'review' || durationRef.current <= 0) return
    if ((event.target as HTMLElement).closest('button')) return
    void seekReview(timeFromClientX(event.clientX))
  }

  function onHandlePointerDown(handle: Handle, event: ReactPointerEvent<HTMLButtonElement>) {
    if (phase !== 'review') return
    event.preventDefault()
    stopLiveLoop()
    stopPreview()
    dragRef.current = handle
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onHandlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const handle = dragRef.current
    if (!handle) return
    moveHandle(handle, timeFromClientX(event.clientX))
  }

  function onHandlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragRef.current) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function onHandleKeyDown(handle: Handle, event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (phase !== 'review') return
    const step = event.shiftKey ? 0.5 : 0.05
    const current = handle === 'start' ? start : end

    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault()
      moveHandle(handle, current - step)
      return
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      moveHandle(handle, current + step)
    }
  }

  function errorMessage(code: RecordError) {
    if (code === 'denied') return t.micDenied
    if (code === 'missing') return t.micMissing
    if (code === 'unsupported') return t.recordUnsupported
    return t.recordFailed
  }

  const startRatio = duration > 0 ? start / duration : 0
  const endRatio = duration > 0 ? end / duration : 1
  const shownTime = phase === 'recording' ? elapsed : phase === 'review' ? end - start : 0
  const shownTotal = phase === 'review' ? duration : elapsed
  const overdubIdle = tracks.length > 0
  const mutedArmed = overdubIdle && recordMuted
  const idleAction = overdubIdle ? (mutedArmed ? t.record : t.playRecord) : t.record
  const idleHint = overdubIdle ? (mutedArmed ? t.recordMutedHint : t.playRecordHint) : t.spaceHint
  const tracksTimeline = Math.max(...tracks.map((item) => item.duration), 0.01)
  const mixTimeline = phase === 'recording' ? Math.max(tracksTimeline, mixTime) : tracksTimeline

  function toggleRecordMuted() {
    const next = !recordMuted
    setRecordMenuOpen(false)
    setRecordMuted(next)
    overdubMutedRef.current = next
    for (const voice of trackVoicesRef.current) {
      const track = tracksRef.current.find((item) => item.id === voice.id)
      if (!track) continue
      voice.gain.gain.value = next ? 0 : trackGain(track)
    }
  }

  return (
    <div className="animate-fade-in">
      {saveNotice && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-5 md:bottom-6" role="status" aria-live="polite">
          <p className="animate-fade-in rounded-full border border-line/70 bg-paper px-4 py-2 text-sm text-ink shadow-sm">
            {saveNotice}
          </p>
        </div>
      )}
      <Link
        to="/practice"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink/70 transition-colors hover:text-ink"
      >
        <BackIcon />
        {t.allSongs}
      </Link>

      {loadingProject ? (
        <CreateSkeleton label={t.loadingProject} />
      ) : (
        <>
      <header className="mb-6 md:mb-8">
        <h1 className="font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
          <InlineRename
            value={projectTitle ?? t.createYourOwn}
            draftValue={projectTitle ?? ''}
            label={t.renameProject}
            disabled={saving || deleting}
            className="w-full cursor-text bg-transparent text-left font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl"
            inputClassName="w-full bg-transparent font-display text-3xl leading-none font-semibold tracking-tight text-ink outline-none sm:text-4xl"
            onCommit={renameProject}
          />
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink/65">{t.createHint}</p>
      </header>

      {loadError && (
        <p className="mb-4 text-sm text-clay" role="alert">
          {loadError}
        </p>
      )}

      <section className="rounded-lg border border-line/70 bg-paper p-3 sm:p-4">
        <div
          ref={wrapRef}
          role={phase === 'review' ? 'slider' : phase === 'idle' || phase === 'recording' ? 'button' : undefined}
          aria-label={phase === 'review' ? t.seekWaveform : phase === 'idle' ? idleAction : phase === 'recording' ? t.stopRecord : undefined}
          aria-valuemin={phase === 'review' ? start : undefined}
          aria-valuemax={phase === 'review' ? end : undefined}
          aria-valuenow={phase === 'review' ? Number(playhead.toFixed(2)) : undefined}
          tabIndex={phase === 'review' || phase === 'idle' || phase === 'recording' ? 0 : undefined}
          onPointerDown={onWavePointerDown}
          onKeyDown={(event) => {
            if (phase !== 'idle' && phase !== 'recording') return
            if (event.key !== 'Enter') return
            if ((event.target as HTMLElement).closest('button')) return
            event.preventDefault()
            event.stopPropagation()
            if (phase === 'idle') {
              void startRecording(!(tracks.length > 0 && recordMuted))
              return
            }
            stopRecording()
          }}
          className={`group relative h-36 overflow-visible rounded-md bg-sand transition-colors sm:h-40 ${phase === 'review' || phase === 'idle' || phase === 'recording' ? 'cursor-pointer' : ''} ${phase === 'idle' || phase === 'recording' ? 'hover:bg-line/70' : ''}`}
        >
          <canvas ref={canvasRef} className="block h-full w-full rounded-md" />

          {phase === 'idle' && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div ref={recordMenuRef} className="pointer-events-auto relative flex w-full flex-col items-center gap-2 px-4">
                <div className="flex items-center overflow-hidden rounded-full bg-clay text-paper shadow-sm transition-colors group-hover:bg-ink">
                  <button
                    type="button"
                    aria-label={idleAction}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => void startRecording(!mutedArmed)}
                    className="grid size-12 place-items-center"
                  >
                    {overdubIdle ? (
                      <span className="flex items-center gap-0.5">
                        {mutedArmed ? <MuteIcon /> : <PlayIcon />}
                        <RecordIcon />
                      </span>
                    ) : (
                      <RecordIcon />
                    )}
                  </button>
                  {overdubIdle && (
                    <button
                      type="button"
                      aria-label={t.recordOptions}
                      aria-haspopup="menu"
                      aria-expanded={recordMenuOpen}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation()
                        setRecordMenuOpen((open) => !open)
                      }}
                      className="grid h-12 w-8 place-items-center border-l border-paper/25"
                    >
                      <ChevronDownIcon />
                    </button>
                  )}
                </div>
                {overdubIdle && recordMenuOpen && (
                  <div
                    role="menu"
                    className="absolute top-full left-1/2 z-20 mt-2 min-w-40 -translate-x-1/2 rounded-md border border-line bg-paper py-1 shadow-sm"
                  >
                    <button
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={mutedArmed}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={toggleRecordMuted}
                      className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-ink hover:bg-sand ${mutedArmed ? 'bg-sand' : ''}`}
                    >
                      <MuteIcon />
                      {t.recordMuted}
                    </button>
                  </div>
                )}
                <span className="max-w-[30rem] text-center text-xs text-ink/50 transition-colors group-hover:text-ink/70">{idleHint}</span>
              </div>
            </div>
          )}

          {phase === 'recording' && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className="flex w-full flex-col items-center gap-2 px-4">
                <span className="grid size-12 place-items-center rounded-full bg-ink text-paper shadow-sm transition-colors group-hover:bg-clay">
                  <StopIcon />
                </span>
                <span className="rounded-full bg-sand/80 px-2 py-0.5 text-xs text-ink/60 transition-colors group-hover:text-ink/75">{t.spaceHint}</span>
                {tracks.length > 0 && !recordMuted && (
                  <span className="max-w-[30rem] text-center text-xs text-ink/50 transition-colors group-hover:text-ink/70">{t.recordHeadphonesHint}</span>
                )}
              </div>
            </div>
          )}

          {phase === 'decoding' && (
            <p className="pointer-events-none absolute inset-0 grid place-items-center bg-sand/70 text-sm text-ink/55">
              {t.decoding}
            </p>
          )}

          {phase === 'review' && duration > 0 && (
            <>
              <TrimHandle
                label={t.startHandle}
                ratio={startRatio}
                value={start}
                duration={duration}
                onPointerDown={(event) => onHandlePointerDown('start', event)}
                onPointerMove={onHandlePointerMove}
                onPointerUp={onHandlePointerUp}
                onKeyDown={(event) => onHandleKeyDown('start', event)}
              />
              <TrimHandle
                label={t.endHandle}
                ratio={endRatio}
                value={end}
                duration={duration}
                onPointerDown={(event) => onHandlePointerDown('end', event)}
                onPointerMove={onHandlePointerMove}
                onPointerUp={onHandlePointerUp}
                onKeyDown={(event) => onHandleKeyDown('end', event)}
              />
            </>
          )}
        </div>

        {phase !== 'idle' && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {phase === 'review' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void togglePlay()}
                  aria-label={playing ? t.pauseSelection : t.playSelection}
                  className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay"
                >
                  {playing ? <PauseIcon /> : <PlayIcon />}
                </button>
                <button
                  type="button"
                  onClick={() => void seekReview(start)}
                  aria-label={t.goToStart}
                  className="grid size-12 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30"
                >
                  <SkipStartIcon />
                </button>
                <button
                  type="button"
                  onClick={() => setReviewLoop((current) => !current)}
                  aria-pressed={reviewLoop}
                  aria-label={t.loop}
                  className={`grid size-12 shrink-0 place-items-center rounded-full transition-colors ${
                    reviewLoop ? 'bg-ink text-paper' : 'border border-line bg-sand text-ink hover:border-ink/30'
                  }`}
                >
                  <LoopIcon />
                </button>
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-tight text-ink">
                {phase === 'recording' ? (
                  <>
                    {t.recording}
                    <span className="recording-dots" aria-hidden="true" />
                  </>
                ) : phase === 'review' ? (
                  t.trimHint
                ) : (
                  t.decoding
                )}
              </p>
              <p className="mt-1 text-xs text-ink/50">
                {phase === 'review'
                  ? `${formatTime(start)} – ${formatTime(end)} · ${formatTime(shownTime)}`
                  : `${formatTime(shownTime)} / ${formatTime(shownTotal)}`}
              </p>
            </div>

            {phase === 'review' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={discardTake}
                  aria-label={t.discardTake}
                  className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30"
                >
                  <CloseIcon />
                </button>
                <button
                  type="button"
                  onClick={keepTake}
                  aria-label={t.keepTake}
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay"
                >
                  <CheckIcon />
                </button>
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="mt-4 text-sm text-clay" role="alert">
            {errorMessage(error)}
          </p>
        )}
      </section>

      {(tracks.length > 0 || historyLength > 0) && (
        <section className="mt-6">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void togglePlayAll()}
              disabled={saving || tracks.length === 0}
              aria-label={playingAll ? t.pauseAll : t.playAll}
              className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay disabled:opacity-40"
            >
              {playingAll ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button
              type="button"
              onClick={() => void goToStart()}
              disabled={saving || tracks.length === 0}
              aria-label={t.goToStart}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30 disabled:opacity-40"
            >
              <SkipStartIcon />
            </button>
            <button
              type="button"
              onClick={() => setMixLoop((current) => !current)}
              disabled={saving || tracks.length === 0 || phase === 'recording' || phase === 'decoding'}
              aria-pressed={mixLoop}
              aria-label={t.loop}
              className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors ${
                mixLoop ? 'bg-ink text-paper' : 'border border-line bg-sand text-ink hover:border-ink/30'
              } disabled:opacity-40`}
            >
              <LoopIcon />
            </button>
            <button
              type="button"
              onClick={revertLast}
              disabled={
                historyLength === 0 ||
                saving ||
                deleting ||
                phase === 'recording' ||
                phase === 'decoding'
              }
              className="ml-1 inline-flex items-center gap-2 rounded-full border border-line bg-sand px-3 py-1.5 text-sm text-ink transition-colors hover:border-ink/30 disabled:opacity-40"
            >
              <RevertIcon />
              {t.revert}
            </button>
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={saving || deleting || loadingProject || phase === 'recording' || phase === 'decoding' || tracks.length === 0}
              className="ml-1 inline-flex items-center gap-2 rounded-full border border-line bg-sand px-3 py-1.5 text-sm text-ink transition-colors hover:border-ink/30 disabled:opacity-40"
            >
              {saving && <span className="size-3.5 animate-spin rounded-full border-2 border-line border-t-ink" aria-hidden="true" />}
              {saving ? t.savingProject : t.saveProject}
            </button>
            <ProjectMenu
              label={t.projectMenu}
              exportLabel={t.exportMix}
              deleteLabel={t.deleteProject}
              disabled={saving || deleting}
              exportDisabled={tracks.every((track) => track.muted)}
              onExport={() => void exportMix()}
              onDelete={
                projectId
                  ? () => {
                      setDeleteError(null)
                      setDeleteOpen(true)
                    }
                  : undefined
              }
            />
          </div>
          {saveError && (
            <p className="mt-2 text-sm text-clay" role="alert">
              {saveError}
            </p>
          )}
          {deleteError && (
            <p className="mt-2 text-sm text-clay" role="alert">
              {deleteError}
            </p>
          )}
          <div className="flex flex-col">
            <TimelineHeader
              timelineDuration={mixTimeline}
              playheadTime={mixTime}
              seekLabel={t.seekWaveform}
              playheadLabel={t.globalPlayhead}
              onSeek={(time) => void seekMix(time)}
            />
            <ul className="flex flex-col">
              {tracks.map((track, index) => {
                const label = trackDisplayName(track, index, t.trackLabel)
                const active = playingTrackId === track.id
                const editing = editingTrackId === track.id
                const timelineDuration = mixTimeline
                const liveLoop = phase === 'recording' && track.looped && !editing
                const liveVisual = liveLoop ? liveLoopVisual(track, timelineDuration) : null
                const shownDuration = editing ? track.sourceDuration : (liveVisual?.duration ?? track.duration)
                const shownSlots = liveVisual?.slots ?? track.slots
                const shownLoopDuration = liveVisual?.loopDuration ?? track.duration / track.slots.length
                const shownPeaks = editing
                  ? track.sourcePeaks
                  : peaksWithoutRepeats(liveVisual?.peaks ?? track.peaks, shownLoopDuration, shownDuration)
                const editTimelineDuration = !editing
                  ? timelineDuration
                  : track.slots.length > 1
                    ? Math.max(timelineDuration, track.sourceDuration)
                    : track.sourceDuration
                return (
                  <li key={track.id}>
                    <article className="flex items-stretch gap-3 pr-3 sm:gap-4 sm:pr-4">
                      <div
                        className={`relative my-1 flex w-52 shrink-0 flex-col gap-2 overflow-visible rounded-md px-2 py-2 sm:w-60 sm:px-3 ${
                          trackMenuId === track.id ? 'z-20' : 'hover:z-20'
                        } border bg-paper ${track.looped ? 'border-dashed border-sea' : 'border-transparent'}`}
                      >
                        <div className="flex items-center gap-1.5">
                          <div className="min-w-0 flex-1">
                            <InlineRename
                              value={label}
                              draftValue={label}
                              label={`${t.renameTrack} ${label}`}
                              disabled={saving}
                              className="w-full min-w-0 cursor-text truncate bg-transparent text-left font-display text-sm leading-tight text-ink sm:text-base"
                              inputClassName="w-full min-w-0 bg-transparent font-display text-sm leading-tight text-ink outline-none sm:text-base"
                              onCommit={(next) => updateTrack(track.id, { name: next })}
                            />
                          </div>
                          <div className="group/loop relative shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleTrackLoop(track.id)}
                              disabled={saving || phase !== 'idle'}
                              aria-pressed={track.looped}
                              aria-label={`${t.markTrackLoop} ${label}`}
                              className={`grid size-6 place-items-center rounded-full transition-colors disabled:opacity-40 [&_svg]:size-3 ${
                                track.looped
                                  ? 'bg-sea text-paper'
                                  : 'border border-line bg-sand text-ink/70 hover:border-ink/30'
                              }`}
                            >
                              <LoopIcon />
                            </button>
                            <span
                              role="tooltip"
                              className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1 hidden w-max max-w-44 -translate-x-1/2 rounded-md border border-line bg-paper px-2 py-1 text-center text-[11px] leading-snug text-ink shadow-sm group-hover/loop:block group-has-[:focus-visible]/loop:block"
                            >
                              {t.markTrackLoop}
                            </span>
                          </div>
                          {editing ? (
                            <div className="flex animate-pop items-center gap-1.5">
                              <button
                                type="button"
                                onClick={cancelTrackEdit}
                                aria-label={`${t.discardTrackEdit} ${label}`}
                                className="grid size-6 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30 [&_svg]:size-3"
                              >
                                <CloseIcon />
                              </button>
                              <button
                                type="button"
                                onClick={confirmTrackEdit}
                                aria-label={`${t.keepTrackEdit} ${label}`}
                                className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay [&_svg]:size-3"
                              >
                                <CheckIcon />
                              </button>
                            </div>
                          ) : (
                            <div className="relative shrink-0" data-track-menu="">
                              <button
                                type="button"
                                aria-label={`${t.trackMenu} ${label}`}
                                aria-haspopup="menu"
                                aria-expanded={trackMenuId === track.id}
                                disabled={saving || deleting}
                                onClick={() => {
                                  setAddSlotTrackId(null)
                                  setTrackMenuId((current) => (current === track.id ? null : track.id))
                                }}
                                className="grid size-6 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30 disabled:opacity-40 [&_svg]:size-3"
                              >
                                <MoreIcon />
                              </button>
                              {trackMenuId === track.id && (
                                <div
                                  role="menu"
                                  className="absolute top-full right-0 z-20 mt-1 min-w-28 rounded-md border border-line bg-paper py-1 shadow-sm"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => startTrackEdit(track)}
                                    className="block w-full px-3 py-1.5 text-left text-sm text-ink hover:bg-sand"
                                  >
                                    {t.editTrack}
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => void deleteTrack(track.id)}
                                    className="block w-full px-3 py-1.5 text-left text-sm text-ink hover:bg-sand"
                                  >
                                    {t.deleteTrack}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void toggleTrackPlay(track)}
                            disabled={saving}
                            aria-label={active ? `${t.pauseTrack} ${label}` : `${t.playTrack} ${label}`}
                            className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay disabled:opacity-40 [&_svg]:size-3"
                          >
                            {active ? <PauseIcon /> : <PlayIcon />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (recordMuteSnapshotRef.current) return
                              updateTrack(track.id, { muted: !track.muted })
                            }}
                            disabled={saving}
                            aria-pressed={track.muted}
                            aria-label={`${t.muteTrack} ${label}`}
                            className={`grid size-6 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-40 [&_svg]:size-3 ${
                              track.muted ? 'bg-ink text-paper' : 'border border-line bg-sand text-ink hover:border-ink/30'
                            }`}
                          >
                            <MuteIcon />
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.01}
                            value={track.volume}
                            disabled={saving}
                            aria-label={`${t.trackVolume} ${label}`}
                            onChange={(event) => updateTrack(track.id, { volume: event.target.valueAsNumber })}
                            className="h-1 w-full min-w-0 flex-1 cursor-pointer accent-clay disabled:opacity-40"
                          />
                        </div>
                      </div>
                      <div
                        className={`relative min-w-0 flex-1 self-stretch ${editing ? 'min-h-28 overflow-visible' : 'min-h-16'}`}
                      >
                        <TrackWaveform
                          peaks={shownPeaks}
                          duration={shownDuration}
                          timelineDuration={editTimelineDuration}
                          playheadTime={editing ? 0 : mixTime}
                          hidePlayhead={!editing && shownSlots.length > 1}
                          seekLabel={t.seekWaveform}
                          editing={editing}
                          trimStart={editStart}
                          trimEnd={editEnd}
                          startLabel={t.startHandle}
                          endLabel={t.endHandle}
                          onSeek={(time) => void seekMix(time)}
                          onTrim={moveTrackHandle}
                        />
                        {!editing &&
                          shownSlots.length > 1 &&
                          shownSlots.map((filled, copy) => {
                            if (copy === 0) return null
                            const loopDuration = shownLoopDuration
                            const copyStart = copy * loopDuration
                            const copyLength = Math.min(loopDuration, Math.max(0, shownDuration - copyStart))
                            if (copyLength <= 0) return null
                            const left = (copyStart / timelineDuration) * 100
                            const width = (copyLength / timelineDuration) * 100
                            const canEditSlot = phase === 'idle' && copy < track.slots.length
                            return (
                              <div
                                key={`${track.id}-copy-${copy}`}
                                className={`group/copy absolute inset-y-1 z-[1] rounded-md border border-dashed ${
                                  filled ? 'border-clay/50 bg-paper' : 'border-ink/25 bg-paper/40'
                                }`}
                                style={{
                                  left: `calc(${left}% + 0.12rem)`,
                                  width: `calc(${width}% - 0.24rem)`,
                                }}
                                onPointerDown={(event) => {
                                  if (event.button !== 0 || timelineDuration <= 0) return
                                  const lane = event.currentTarget.parentElement
                                  if (!lane) return
                                  const rect = lane.getBoundingClientRect()
                                  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
                                  void seekMix(ratio * timelineDuration)
                                }}
                              >
                                <span className="pointer-events-none absolute inset-0 grid place-items-center px-1 text-center text-[11px] leading-none text-ink/70">
                                  {filled ? t.repeatFrame : t.pauseFrame}
                                </span>
                                {canEditSlot && (
                                  <div className="absolute top-1 right-1 z-10 flex gap-1 opacity-0 transition-opacity pointer-events-none group-hover/copy:pointer-events-auto group-hover/copy:opacity-100 group-focus-within/copy:pointer-events-auto group-focus-within/copy:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100">
                                    {filled ? (
                                      <button
                                        type="button"
                                        onPointerDown={(event) => event.stopPropagation()}
                                        onClick={() => setTrackSlotFilled(track.id, copy, false)}
                                        disabled={saving}
                                        aria-label={`${t.leaveFrameEmpty} ${label}`}
                                        className="grid size-6 place-items-center rounded-full border border-line bg-paper/90 text-ink shadow-sm hover:border-ink/30 disabled:opacity-40 [&_svg]:size-3"
                                      >
                                        <EmptyFrameIcon />
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onPointerDown={(event) => event.stopPropagation()}
                                        onClick={() => setTrackSlotFilled(track.id, copy, true)}
                                        disabled={saving}
                                        aria-label={`${t.fillEmptyFrame} ${label}`}
                                        className="grid size-6 place-items-center rounded-full border border-line bg-paper/90 text-ink shadow-sm hover:border-ink/30 disabled:opacity-40 [&_svg]:size-3"
                                      >
                                        <PlusIcon />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onPointerDown={(event) => event.stopPropagation()}
                                      onClick={() => removeTrackSlot(track.id, copy)}
                                      disabled={saving}
                                      aria-label={`${t.removeLoopCopy} ${label}`}
                                      className="grid size-6 place-items-center rounded-full border border-line bg-paper/90 text-ink shadow-sm hover:border-ink/30 disabled:opacity-40 [&_svg]:size-3"
                                    >
                                      <CloseIcon />
                                    </button>
                                  </div>
                                )}
                              </div>
                            )
                          })}
                      </div>
                      <div
                        className="flex w-8 shrink-0 flex-col items-center justify-center gap-1 sm:w-9"
                        data-add-slot=""
                      >
                        {!editing && phase === 'idle' && addSlotTrackId !== track.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setTrackMenuId(null)
                              setAddSlotTrackId(track.id)
                            }}
                            disabled={saving}
                            aria-expanded={false}
                            aria-label={`${t.addTrackFrame} ${label}`}
                            className="grid size-7 place-items-center rounded-full border border-dashed border-ink/20 bg-sand/70 text-ink/60 transition-colors hover:border-ink/35 hover:bg-sand hover:text-ink/80 disabled:opacity-40 [&_svg]:size-3.5"
                          >
                            <PlusIcon />
                          </button>
                        )}
                        {!editing && phase === 'idle' && addSlotTrackId === track.id && (
                          <>
                            <button
                              type="button"
                              onClick={() => appendTrackSlot(track.id, true)}
                              disabled={saving}
                              aria-label={`${t.addLoopCopy} ${label}`}
                              className="grid size-7 place-items-center rounded-full border border-dashed border-ink/20 bg-sand/70 text-ink/60 transition-colors hover:border-ink/35 hover:bg-sand hover:text-ink/80 disabled:opacity-40 [&_svg]:size-3.5"
                            >
                              <LoopIcon />
                            </button>
                            <button
                              type="button"
                              onClick={() => appendTrackSlot(track.id, false)}
                              disabled={saving}
                              aria-label={`${t.addEmptyFrame} ${label}`}
                              className="grid size-7 place-items-center rounded-full border border-dashed border-ink/20 bg-sand/70 text-ink/60 transition-colors hover:border-ink/35 hover:bg-sand hover:text-ink/80 disabled:opacity-40 [&_svg]:size-3.5"
                            >
                              <EmptyFrameIcon />
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      {notesReady && (
        <section className="mt-6 rounded-lg border border-line/70 bg-paper">
          <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
            <button
              type="button"
              onClick={() => setNotesOpen((open) => !open)}
              aria-expanded={notesOpen}
              className="flex min-w-0 flex-1 items-center justify-between gap-3 py-1 text-left text-ink"
            >
              <span className="font-display text-lg leading-tight font-semibold">{t.projectNotes}</span>
              <span className={`text-ink/50 transition-transform ${notesOpen ? 'rotate-180' : ''}`}>
                <ChevronDownIcon />
              </span>
            </button>
            {notesOpen && notesEditing && (
              <div className="flex animate-pop items-center gap-1.5">
                <button
                  type="button"
                  onClick={cancelNotesEdit}
                  disabled={saving || deleting}
                  aria-label={t.cancelNotes}
                  className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30 disabled:opacity-40"
                >
                  <CloseIcon />
                </button>
                <button
                  type="button"
                  onClick={() => void saveNotesEdit()}
                  disabled={saving || deleting}
                  aria-label={t.saveNotes}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-clay disabled:opacity-40"
                >
                  <CheckIcon />
                </button>
              </div>
            )}
          </div>
          {notesOpen && (
            <div className="border-t border-line/70 px-3 pb-3 sm:px-4 sm:pb-4">
              <textarea
                value={notesEditing ? notesDraft : projectNotes}
                readOnly={!notesEditing}
                placeholder={t.notesPlaceholder}
                onClick={() => {
                  if (notesEditing) return
                  startNotesEdit()
                }}
                onFocus={() => {
                  if (notesEditing) return
                  startNotesEdit()
                }}
                onChange={(event) => setNotesDraft(event.target.value)}
                className="mt-3 min-h-56 w-full resize-y rounded-md border border-line/70 bg-sand px-3 py-3 text-[15px] leading-relaxed text-ink outline-none placeholder:text-ink/40 focus:border-ink/30"
              />
            </div>
          )}
        </section>
      )}
        </>
      )}

      {blocker.state === 'blocked' && (
        <LeaveWarning
          title={t.leaveTitle}
          body={t.leaveBody}
          stayLabel={t.leaveStay}
          leaveLabel={t.leaveLeave}
          onStay={() => blocker.reset()}
          onLeave={() => {
            clearCreateHandoff()
            void clearCreateStash()
            blocker.proceed()
          }}
        />
      )}

      {blockingSave && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ink/25 px-5"
          role="alertdialog"
          aria-modal="true"
          aria-busy="true"
          aria-live="polite"
          aria-labelledby="save-loading-title"
        >
          <div className="flex items-center gap-3 rounded-lg border border-line/70 bg-paper px-5 py-4 shadow-sm">
            <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-ink" aria-hidden="true" />
            <p id="save-loading-title" className="text-sm text-ink">
              {t.savingProject}
            </p>
          </div>
        </div>
      )}

      {limitOpen && (
        <ProjectLimitDialog
          title={t.projectLimitTitle}
          body={t.projectLimitBody}
          closeLabel={t.projectLimitClose}
          upgradeLabel={t.projectLimitUpgrade}
          noPlansLabel={t.projectLimitNoPlans}
          onClose={() => setLimitOpen(false)}
        />
      )}

      {titleOpen && (
        <SaveTitleDialog
          title={t.saveTitle}
          value={titleDraft}
          placeholder={t.saveTitlePlaceholder}
          cancelLabel={t.saveCancel}
          saveLabel={t.saveProject}
          onChange={setTitleDraft}
          onCancel={() => setTitleOpen(false)}
          onSave={() => {
            const next = titleDraft.trim() || t.saveTitlePlaceholder
            setTitleOpen(false)
            void persistSession(next)
          }}
        />
      )}

      {deleteOpen && (
        <DeleteProjectDialog
          title={t.deleteProjectTitle}
          body={t.deleteProjectBody}
          cancelLabel={t.saveCancel}
          deleteLabel={deleting ? t.deletingProject : t.deleteProject}
          deleting={deleting}
          onCancel={() => {
            if (deleting) return
            setDeleteOpen(false)
          }}
          onDelete={() => void confirmDeleteProject()}
        />
      )}
    </div>
  )
}

function InlineRename({
  value,
  draftValue,
  label,
  disabled,
  className,
  inputClassName,
  onCommit,
}: {
  value: string
  draftValue: string
  label: string
  disabled?: boolean
  className: string
  inputClassName: string
  onCommit: (next: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(draftValue)
  const inputRef = useRef<HTMLInputElement>(null)
  const skipCommitRef = useRef(false)

  useEffect(() => {
    if (!editing) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [editing])

  function commit() {
    const next = draft.trim()
    setEditing(false)
    if (!next || next === value) return
    onCommit(next)
  }

  function cancel() {
    skipCommitRef.current = true
    setDraft(draftValue)
    setEditing(false)
  }

  if (!editing) {
    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        onClick={() => {
          skipCommitRef.current = false
          setDraft(draftValue)
          setEditing(true)
        }}
        className={`${className} disabled:opacity-40`}
      >
        {value}
      </button>
    )
  }

  return (
    <input
      ref={inputRef}
      value={draft}
      aria-label={label}
      disabled={disabled}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        if (skipCommitRef.current) {
          skipCommitRef.current = false
          return
        }
        commit()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          commit()
          return
        }
        if (event.key !== 'Escape') return
        event.preventDefault()
        cancel()
      }}
      className={inputClassName}
    />
  )
}

function CreateSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <p className="sr-only">{label}</p>
      <div className="mb-6 md:mb-8">
        <div className="h-9 w-56 animate-skeleton rounded-md bg-line/80 sm:h-10 sm:w-72" />
        <div className="mt-3 h-4 w-full max-w-xl animate-skeleton rounded-md bg-line/60" />
      </div>
      <div className="rounded-lg border border-line/70 bg-paper p-3 sm:p-4">
        <div className="h-36 animate-skeleton rounded-md bg-sand sm:h-40" />
      </div>
      <div className="mt-6">
        <div className="mb-4 flex items-center gap-1.5">
          <div className="size-9 animate-skeleton rounded-full bg-line/80" />
          <div className="size-9 animate-skeleton rounded-full bg-line/70" />
          <div className="size-9 animate-skeleton rounded-full bg-line/70" />
          <div className="size-9 animate-skeleton rounded-full bg-line/70" />
          <div className="h-8 w-16 animate-skeleton rounded-full bg-line/70" />
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-stretch gap-3 sm:gap-4">
            <div className="h-20 w-52 animate-skeleton rounded-md bg-paper sm:w-60" />
            <div className="h-20 min-w-0 flex-1 animate-skeleton rounded-md bg-line/50" />
          </div>
          <div className="flex items-stretch gap-3 sm:gap-4">
            <div className="h-20 w-52 animate-skeleton rounded-md bg-paper sm:w-60" />
            <div className="h-20 min-w-0 flex-1 animate-skeleton rounded-md bg-line/50" />
          </div>
        </div>
      </div>
    </div>
  )
}

function ProjectLimitDialog({
  title,
  body,
  closeLabel,
  upgradeLabel,
  noPlansLabel,
  onClose,
}: {
  title: string
  body: string
  closeLabel: string
  upgradeLabel: string
  noPlansLabel: string
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [noPlans, setNoPlans] = useState(false)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onClose()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/25 px-5">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-limit-title"
        aria-describedby="project-limit-body"
        className="relative w-full max-w-sm rounded-lg border border-line/70 bg-paper p-5 shadow-sm"
      >
        <h2 id="project-limit-title" className="font-display text-xl leading-tight font-semibold text-ink">
          {title}
        </h2>
        <p id="project-limit-body" className="mt-2 text-sm leading-relaxed text-ink/65">
          {body}
        </p>
        {noPlans && (
          <p className="mt-3 text-sm leading-relaxed text-ink" role="status">
            {noPlansLabel}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              track('upgrade')
              setNoPlans(true)
            }}
            className="rounded-full border border-line bg-sand px-4 py-2 text-sm text-ink transition-colors hover:border-ink/30"
          >
            {upgradeLabel}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-full bg-ink px-4 py-2 text-sm text-paper transition-colors hover:bg-clay"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

function SaveTitleDialog({
  title,
  value,
  placeholder,
  cancelLabel,
  saveLabel,
  onChange,
  onCancel,
  onSave,
}: {
  title: string
  value: string
  placeholder: string
  cancelLabel: string
  saveLabel: string
  onChange: (value: string) => void
  onCancel: () => void
  onSave: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCancel()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/25 px-5">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 cursor-default" onClick={onCancel} />
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-title"
        className="relative w-full max-w-sm rounded-lg border border-line/70 bg-paper p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <h2 id="save-title" className="font-display text-xl leading-tight font-semibold text-ink">
          {title}
        </h2>
        <input
          ref={inputRef}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="mt-4 w-full rounded-md border border-line bg-sand/60 px-3 py-2.5 text-ink outline-none transition-colors focus:border-ink/30"
        />
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-3 py-1.5 text-sm text-ink/60 transition-colors hover:text-ink"
          >
            {cancelLabel}
          </button>
          <button type="submit" className="rounded-full bg-ink px-3 py-1.5 text-sm text-paper transition-colors hover:bg-clay">
            {saveLabel}
          </button>
        </div>
      </form>
    </div>
  )
}

function LeaveWarning({
  title,
  body,
  stayLabel,
  leaveLabel,
  onStay,
  onLeave,
}: {
  title: string
  body: string
  stayLabel: string
  leaveLabel: string
  onStay: () => void
  onLeave: () => void
}) {
  const stayRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    stayRef.current?.focus()
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onStay()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onStay])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/25 px-5">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 cursor-default" onClick={onStay} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="leave-title"
        aria-describedby="leave-body"
        className="relative w-full max-w-sm rounded-lg border border-line/70 bg-paper p-5 shadow-sm"
      >
        <h2 id="leave-title" className="font-display text-xl leading-tight font-semibold text-ink">
          {title}
        </h2>
        <p id="leave-body" className="mt-2 text-sm leading-relaxed text-ink/65">
          {body}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={stayRef}
            type="button"
            onClick={onStay}
            className="rounded-full bg-ink px-4 py-2 text-sm text-paper transition-colors hover:bg-clay"
          >
            {stayLabel}
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="rounded-full border border-line bg-sand px-4 py-2 text-sm text-ink transition-colors hover:border-ink/30"
          >
            {leaveLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

function TimelineHeader({
  timelineDuration,
  playheadTime,
  seekLabel,
  playheadLabel,
  onSeek,
}: {
  timelineDuration: number
  playheadTime: number
  seekLabel: string
  playheadLabel: string
  onSeek: (time: number) => void
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const marks = guideMarks(timelineDuration)
  const playRatio = timelineDuration > 0 ? Math.min(1, Math.max(0, playheadTime / timelineDuration)) : 0
  const minLabelPx = 22
  const beatPx = width > 0 && marks.length > 1 ? width / (marks.length - 1) : width
  const labelStep = beatPx >= minLabelPx ? 1 : beatPx * 2 >= minLabelPx ? 2 : GUIDE_BEATS

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return

    const update = () => setWidth(wrap.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [])

  function seekFromEvent(event: ReactPointerEvent<HTMLDivElement>) {
    const wrap = wrapRef.current
    if (!wrap || event.button !== 0 || timelineDuration <= 0) return
    const rect = wrap.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    onSeek(ratio * timelineDuration)
  }

  return (
    <div className="flex items-stretch gap-3 pr-3 sm:gap-4 sm:pr-4">
      <div className="w-52 shrink-0 sm:w-60" />
      <div
        ref={wrapRef}
        role="slider"
        aria-label={seekLabel}
        aria-valuemin={0}
        aria-valuemax={timelineDuration}
        aria-valuenow={Number(playheadTime.toFixed(2))}
        aria-valuetext={playheadLabel}
        tabIndex={0}
        onPointerDown={seekFromEvent}
        className="relative min-w-0 flex-1 cursor-pointer select-none"
      >
        <div className="relative mt-4 h-5">
          {marks.map((mark) => {
            const showLabel = (mark.n - 1) % labelStep === 0
            if (!showLabel) return null
            return (
              <span
                key={mark.n}
                className={`absolute top-0 text-[10px] leading-none ${mark.ratio >= 0.98 ? '-translate-x-full' : mark.ratio > 0 ? '-translate-x-1/2' : ''} ${mark.n === 1 || (mark.n - 1) % GUIDE_BEATS === 0 ? 'font-medium text-ink/70' : 'text-ink/40'}`}
                style={{ left: `${mark.ratio * 100}%` }}
              >
                {mark.n}
              </span>
            )
          })}
        </div>
        <div className="relative mt-1 h-3 overflow-visible">
          {marks.map((mark) => (
            <span
              key={`tick-${mark.n}`}
              className={`absolute top-0 h-full w-px ${mark.n === 1 || (mark.n - 1) % GUIDE_BEATS === 0 ? 'bg-ink/20' : 'bg-ink/10'}`}
              style={{ left: `${mark.ratio * 100}%` }}
            />
          ))}
          <span
            className="absolute top-0 z-10 flex h-full -translate-x-1/2 flex-col items-center"
            style={{ left: `${playRatio * 100}%` }}
          >
            <span className="size-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-clay" />
            <span className="w-0.5 flex-1 bg-clay" />
          </span>
        </div>
      </div>
      <div className="w-8 shrink-0 sm:w-9" />
    </div>
  )
}

function TrackWaveform({
  peaks,
  duration,
  timelineDuration,
  playheadTime,
  hidePlayhead = false,
  seekLabel,
  editing = false,
  trimStart = 0,
  trimEnd = 0,
  startLabel,
  endLabel,
  onSeek,
  onTrim,
}: {
  peaks: Float32Array
  duration: number
  timelineDuration: number
  playheadTime: number
  hidePlayhead?: boolean
  seekLabel: string
  editing?: boolean
  trimStart?: number
  trimEnd?: number
  startLabel?: string
  endLabel?: string
  onSeek: (time: number) => void
  onTrim?: (handle: Handle, time: number) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Handle | null>(null)
  const durationRef = useRef(duration)
  const timelineDurationRef = useRef(timelineDuration)
  const onTrimRef = useRef(onTrim)

  durationRef.current = duration
  timelineDurationRef.current = timelineDuration
  onTrimRef.current = onTrim

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const draw = () => {
      const contentRatio = timelineDuration > 0 ? Math.min(1, duration / timelineDuration) : 1
      const startRatio = editing && duration > 0 ? trimStart / duration : 0
      const endRatio = editing && duration > 0 ? trimEnd / duration : 1
      drawWaveform(canvas, peaks, {
        startRatio,
        endRatio,
        playheadRatio: editing || hidePlayhead || timelineDuration <= 0 ? null : Math.min(1, playheadTime / timelineDuration),
        dimOutside: editing,
        contentRatio,
      })
    }

    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [peaks, duration, timelineDuration, playheadTime, hidePlayhead, editing, trimStart, trimEnd])

  function timeFromClientX(clientX: number) {
    const wrap = wrapRef.current
    if (!wrap || durationRef.current <= 0) return 0
    const rect = wrap.getBoundingClientRect()
    const contentRatio =
      timelineDurationRef.current > 0 ? Math.min(1, durationRef.current / timelineDurationRef.current) : 1
    const contentWidth = rect.width * contentRatio
    if (contentWidth <= 0) return 0
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / contentWidth))
    return ratio * durationRef.current
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const wrap = wrapRef.current
    if (!wrap || event.button !== 0 || timelineDuration <= 0) return
    if (editing) return
    const rect = wrap.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    onSeek(ratio * timelineDuration)
  }

  function onHandlePointerDown(handle: Handle, event: ReactPointerEvent<HTMLButtonElement>) {
    if (!editing) return
    event.preventDefault()
    event.stopPropagation()
    dragRef.current = handle
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onHandlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const handle = dragRef.current
    if (!handle) return
    onTrimRef.current?.(handle, timeFromClientX(event.clientX))
  }

  function onHandlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragRef.current) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function onHandleKeyDown(handle: Handle, event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (!editing) return
    const step = event.shiftKey ? 0.5 : 0.05
    const current = handle === 'start' ? trimStart : trimEnd

    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault()
      onTrim?.(handle, current - step)
      return
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      onTrim?.(handle, current + step)
    }
  }

  const startRatio = duration > 0 ? trimStart / duration : 0
  const endRatio = duration > 0 ? trimEnd / duration : 1
  const contentRatio = timelineDuration > 0 ? Math.min(1, duration / timelineDuration) : 1

  return (
    <div
      ref={wrapRef}
      role={editing ? undefined : 'slider'}
      aria-label={editing ? undefined : seekLabel}
      aria-valuemin={editing ? undefined : 0}
      aria-valuemax={editing ? undefined : timelineDuration}
      aria-valuenow={editing ? undefined : Number(playheadTime.toFixed(2))}
      tabIndex={editing ? undefined : 0}
      onPointerDown={onPointerDown}
      className={`absolute inset-0 ${editing ? 'overflow-visible' : 'cursor-pointer overflow-hidden'}`}
    >
      {!editing &&
        guideMarks(timelineDuration).map((mark) => (
          <span
            key={mark.n}
            className={`pointer-events-none absolute top-0 h-full w-px ${mark.n === 1 || (mark.n - 1) % GUIDE_BEATS === 0 ? 'bg-ink/15' : 'bg-ink/8'}`}
            style={{ left: `${mark.ratio * 100}%` }}
          />
        ))}
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
      {hidePlayhead && timelineDuration > 0 && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 z-[2] w-px bg-clay"
          style={{ left: `${Math.min(100, Math.max(0, (playheadTime / timelineDuration) * 100))}%` }}
        />
      )}
      {editing && startLabel && endLabel && (
        <>
          <TrimHandle
            label={startLabel}
            ratio={startRatio * contentRatio}
            value={trimStart}
            duration={duration}
            onPointerDown={(event) => onHandlePointerDown('start', event)}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            onKeyDown={(event) => onHandleKeyDown('start', event)}
          />
          <TrimHandle
            label={endLabel}
            ratio={endRatio * contentRatio}
            value={trimEnd}
            duration={duration}
            onPointerDown={(event) => onHandlePointerDown('end', event)}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            onKeyDown={(event) => onHandleKeyDown('end', event)}
          />
        </>
      )}
    </div>
  )
}

function TrimHandle({
  label,
  ratio,
  value,
  duration,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onKeyDown,
}: {
  label: string
  ratio: number
  value: number
  duration: number
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => void
}) {
  return (
    <button
      type="button"
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={Number(value.toFixed(2))}
      aria-valuetext={formatTime(value)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className="absolute top-0 z-10 flex h-full w-8 -translate-x-1/2 cursor-ew-resize touch-none flex-col items-center"
      style={{ left: `${ratio * 100}%` }}
    >
      <span className="mt-1 rounded-full bg-ink px-1.5 py-0.5 text-[10px] tracking-wide text-paper uppercase">
        {label}
      </span>
      <span className="mt-1 w-0.5 flex-1 bg-clay" />
      <span className="mb-1 size-3 rounded-full border-2 border-paper bg-clay shadow-sm" />
    </button>
  )
}

function drawWaveform(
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

function guideMarks(timelineDuration: number) {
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

function trackGain(track: SessionTrack) {
  if (track.muted) return 0
  return track.volume
}

function playBuffer(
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

function stopSource(source: AudioBufferSourceNode | null) {
  if (!source) return
  source.onended = null
  try {
    source.stop()
  } catch {
    // already stopped
  }
}

function stopVoices(voices: TrackVoice[]) {
  for (const voice of voices) {
    stopSource(voice.source)
    voice.gain.disconnect()
  }
}
