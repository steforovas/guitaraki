import { useCallback, useEffect, useRef, useState } from 'react'
import { useBeforeUnload, useBlocker, useLocation, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../../../auth/AuthProvider'
import { useLocale } from '../../../../i18n/locale'
import { rememberReturnPath } from '../../../../lib/authReturn'
import {
  ANALYSER_SIZE,
  ensureAudioContext,
  playBuffer,
  stopSource,
  stopVoices,
  trackGain,
  type TrackVoice,
} from '../../../../lib/createPlayback'
import {
  clearCreateHandoff,
  clearCreateStash,
  deleteCreateProject,
  deleteCreateTrack,
  hasCreateHandoff,
  isProjectLimitError,
  loadCreateProject,
  markCreateHandoff,
  readCreateStash,
  saveCreateNames,
  saveCreateNotes,
  saveCreateProject,
  stashCreateSession,
  stashFromTracks,
} from '../../../../lib/createProjects'
import {
  cloneTracks,
  clearHeldHistory,
  dropTrackFingerprint,
  fillLoopedTracks,
  holdCreateHistory,
  mixFingerprint,
  nameFingerprint,
  peekHeldHistory,
  playbackFromTrim,
  sessionTracksFromAudio,
  type Handle,
  type Phase,
  type SessionTrack,
} from '../../../../lib/createSession'
import {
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
  stopStream,
  type RecordError,
} from '../../../../lib/recorder'
import { WAVE_BUCKETS } from '../../../../lib/waveform'

export function useCreateSession() {
  const { t } = useLocale()
  const { user, loading: authLoading } = useAuth()
  const { id: routeProjectId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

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
  const mountedRef = useRef(true)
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
  const onLivePeaksRef = useRef<() => void>(() => {})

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

        const ctx = ensureAudioContext(ctxRef.current)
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
          clearHeldHistory()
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
      const ctx = ensureAudioContext(ctxRef.current)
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
        onLivePeaksRef.current()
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
    const ctx = ensureAudioContext(ctxRef.current)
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
        holdCreateHistory(saved.id, historyRef.current)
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

  function toggleTrackMute(id: string) {
    if (recordMuteSnapshotRef.current) return
    const track = tracksRef.current.find((item) => item.id === id)
    if (!track) return
    updateTrack(id, { muted: !track.muted })
  }

  function renameProject(next: string) {
    setProjectTitle(next)
    setSaveNotice(null)
    void autosaveNames(next, tracksRef.current)
  }

  async function confirmDeleteProject() {
    if (deleting) return
    stopAllPlayback()
    if (!projectId) {
      skipBlockRef.current = true
      setDeleteOpen(false)
      clearCreateHandoff()
      void clearCreateStash()
      navigate('/practice')
      return
    }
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

  function beginReviewTrim(handle: Handle) {
    if (phase !== 'review') return false
    stopLiveLoop()
    stopPreview()
    return handle === 'start' || handle === 'end'
  }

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

  function confirmSaveTitle() {
    const next = titleDraft.trim() || t.saveTitlePlaceholder
    setTitleOpen(false)
    void persistSession(next)
  }

  function stayOnPage() {
    blocker.reset?.()
  }

  function leavePage() {
    clearCreateHandoff()
    void clearCreateStash()
    blocker.proceed?.()
  }

  function recordErrorMessage(code: RecordError) {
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

  return {
    phase,
    error,
    elapsed,
    duration,
    start,
    end,
    playing,
    reviewLoop,
    setReviewLoop,
    playhead,
    peaks,
    peaksRef,
    onLivePeaksRef,
    durationRef,
    tracks,
    editingTrackId,
    editStart,
    editEnd,
    playingTrackId,
    playingAll,
    mixLoop,
    setMixLoop,
    mixTime,
    projectId,
    projectTitle,
    projectNotes,
    notesDraft,
    setNotesDraft,
    notesOpen,
    setNotesOpen,
    notesEditing,
    notesReady,
    saving,
    blockingSave,
    saveNotice,
    saveError,
    titleOpen,
    setTitleOpen,
    titleDraft,
    setTitleDraft,
    limitOpen,
    setLimitOpen,
    loadingProject,
    deleteOpen,
    setDeleteOpen,
    setDeleteError,
    deleting,
    deleteError,
    recordMenuOpen,
    setRecordMenuOpen,
    recordMuted,
    trackMenuId,
    setTrackMenuId,
    addSlotTrackId,
    setAddSlotTrackId,
    historyLength,
    loadError,
    blocker,
    startRatio,
    endRatio,
    shownTime,
    shownTotal,
    overdubIdle,
    mutedArmed,
    idleAction,
    idleHint,
    mixTimeline,
    startRecording,
    stopRecording,
    togglePlay,
    seekReview,
    discardTake,
    keepTake,
    toggleTrackPlay,
    togglePlayAll,
    exportMix,
    onSave,
    startNotesEdit,
    cancelNotesEdit,
    saveNotesEdit,
    goToStart,
    seekMix,
    updateTrack,
    toggleTrackMute,
    renameProject,
    confirmDeleteProject,
    cancelTrackEdit,
    confirmTrackEdit,
    startTrackEdit,
    deleteTrack,
    appendTrackSlot,
    setTrackSlotFilled,
    removeTrackSlot,
    toggleTrackLoop,
    moveTrackHandle,
    moveHandle,
    beginReviewTrim,
    toggleRecordMuted,
    revertLast,
    persistSession,
    confirmSaveTitle,
    stayOnPage,
    leavePage,
    recordErrorMessage,
  }
}
