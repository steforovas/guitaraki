import * as alphaTab from '@coderline/alphatab'
import { useEffect, useRef, useState } from 'react'
import { project, type Track } from './data/project'

const backing = project.tracks.find((track) => track.role === 'backing')
const riffs = project.tracks.filter((track) => track.role === 'riff')

function App() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [repeat, setRepeat] = useState(true)
  const [missingId, setMissingId] = useState<string | null>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const activeIdRef = useRef<string | null>(null)

  useEffect(() => {
    const audio = new Audio()
    audio.loop = true
    audioRef.current = audio

    const onEnded = () => setPlaying(false)
    const onError = () => {
      setPlaying(false)
      setMissingId(activeIdRef.current)
    }
    const onTime = () => setCurrentTime(audio.currentTime)
    const onMeta = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('loadedmetadata', onMeta)

    return () => {
      audio.pause()
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('loadedmetadata', onMeta)
    }
  }, [])

  function togglePlay(track: Track) {
    const audio = audioRef.current
    if (!audio) return

    setMissingId(null)

    if (activeId === track.id) {
      if (playing) {
        audio.pause()
        setPlaying(false)
        return
      }
      audio.play().catch(() => setMissingId(track.id))
      setPlaying(true)
      return
    }

    audio.src = track.src
    audio.loop = repeat
    audio.currentTime = 0
    setCurrentTime(0)
    setDuration(0)
    activeIdRef.current = track.id
    setActiveId(track.id)
    setOpenId(track.id)
    audio.play().then(
      () => {
        if (audio.error) {
          setPlaying(false)
          setMissingId(track.id)
          return
        }
        setPlaying(true)
      },
      () => {
        setPlaying(false)
        setMissingId(track.id)
      },
    )
  }

  function seek(time: number) {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = time
    setCurrentTime(time)
  }

  function toggleRepeat() {
    const next = !repeat
    setRepeat(next)
    if (audioRef.current) audioRef.current.loop = next
  }

  return (
    <main className="mx-auto min-h-svh max-w-6xl px-5 py-10 sm:py-16">
      <header className="mb-10">
        <p className="text-xs font-medium tracking-[0.18em] text-clay uppercase">Project</p>
        <h1 className="font-display mt-2 text-4xl leading-none font-semibold tracking-tight text-ink">{project.title}</h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink/70">{project.description}</p>
      </header>

      {backing && (
        <section className="mb-8">
          <TrackCard
            track={backing}
            featured
            open={openId === backing.id}
            active={activeId === backing.id}
            playing={playing && activeId === backing.id}
            repeat={repeat}
            missing={missingId === backing.id}
            currentTime={currentTime}
            duration={duration}
            onSeek={seek}
            onOpen={() => setOpenId(openId === backing.id ? null : backing.id)}
            onPlay={() => togglePlay(backing)}
            onRepeat={toggleRepeat}
          />
        </section>
      )}

      <section>
        <h2 className="mb-3 text-xs font-medium tracking-[0.18em] text-clay uppercase">Riffs</h2>
        <ul className="flex flex-col gap-2">
          {riffs.map((track) => (
            <li key={track.id}>
              <TrackCard
                track={track}
                open={openId === track.id}
                active={activeId === track.id}
                playing={playing && activeId === track.id}
                repeat={repeat}
                missing={missingId === track.id}
                currentTime={currentTime}
                duration={duration}
                onSeek={seek}
                onOpen={() => setOpenId(openId === track.id ? null : track.id)}
                onPlay={() => togglePlay(track)}
                onRepeat={toggleRepeat}
              />
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

type TrackCardProps = {
  track: Track
  featured?: boolean
  open: boolean
  active: boolean
  playing: boolean
  repeat: boolean
  missing: boolean
  currentTime: number
  duration: number
  onSeek: (time: number) => void
  onOpen: () => void
  onPlay: () => void
  onRepeat: () => void
}

function TrackCard({
  track,
  featured,
  open,
  active,
  playing,
  repeat,
  missing,
  currentTime,
  duration,
  onSeek,
  onOpen,
  onPlay,
  onRepeat,
}: TrackCardProps) {
  const [knownDuration, setKnownDuration] = useState(0)

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'metadata'
    audio.src = track.src
    const onMeta = () => {
      if (Number.isFinite(audio.duration)) setKnownDuration(audio.duration)
    }
    audio.addEventListener('loadedmetadata', onMeta)
    return () => {
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.src = ''
    }
  }, [track.src])

  const shownTime = active ? currentTime : 0
  const shownDuration = active && duration > 0 ? duration : knownDuration

  return (
    <article
      className={
        featured
          ? 'cursor-default overflow-hidden rounded-md border border-transparent bg-ink text-paper transition-colors hover:border-line [&_a]:cursor-pointer [&_button]:cursor-pointer'
          : 'cursor-default overflow-hidden rounded-md border border-line bg-paper transition-colors hover:border-ink/40 [&_a]:cursor-pointer [&_button]:cursor-pointer'
      }
    >
      <div className="flex items-center gap-3 p-3 sm:p-4">
        <PlayButton featured={featured} playing={playing} onPlay={onPlay} label={track.title} />
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <span className="font-display text-lg leading-tight">{track.title}</span>
          <span className={`mt-0.5 block text-sm ${featured ? 'text-paper/65' : 'text-ink/60'}`}>
            {track.description}
          </span>
          {track.startsAt && (
            <span className={`mt-1 block text-xs ${featured ? 'text-paper/55' : 'text-ink/50'}`}>
              Starts at {track.startsAt}
            </span>
          )}
        </button>
      </div>

      {!missing && (
        <div className="px-4 pb-3">
          <input
            type="range"
            min={0}
            max={shownDuration || 0}
            step={0.1}
            value={Math.min(shownTime, shownDuration || 0)}
            disabled={!active}
            aria-label="Playback position"
            onChange={(event) => {
              if (!active) return
              onSeek(Number(event.target.value))
            }}
            className={`block w-full ${featured ? 'accent-paper' : 'accent-ink'}`}
          />
          <p className={`mt-1.5 text-xs ${featured ? 'text-paper/55' : 'text-ink/50'}`}>
            {formatTime(shownTime)} / {formatTime(shownDuration)}
            {active && (playing ? ' · playing' : ' · paused')}
            {active && repeat ? ' · on repeat' : ''}
          </p>
        </div>
      )}

      {open && (
        <div className={`border-t px-4 pt-2 pb-4 ${featured ? 'border-white/10' : 'border-line'}`}>
          <div className="mb-2 flex items-start justify-between gap-3">
            {track.tuning ? (
              <p className="min-w-0">
                <span className={`block text-[11px] tracking-[0.16em] uppercase ${featured ? 'text-amber' : 'text-clay'}`}>
                  Tuning
                </span>
                {track.alternateTuning && (
                  <span className={`mt-0.5 block text-xs ${featured ? 'text-paper/70' : 'text-ink/60'}`}>
                    Alternated tuning
                  </span>
                )}
                <span className={`mt-0.5 block font-mono text-sm tracking-wide ${featured ? 'text-paper' : 'text-ink'}`}>
                  {emphasizeASharp(track.tuning)}
                </span>
              </p>
            ) : (
              <span />
            )}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onRepeat}
                aria-pressed={repeat}
                className={`rounded-full px-2.5 py-1 text-xs transition-colors ${
                  repeat
                    ? featured
                      ? 'bg-paper text-ink hover:bg-paper/80'
                      : 'bg-ink text-paper hover:bg-clay'
                    : featured
                      ? 'bg-white/10 text-paper/80 hover:bg-white/20'
                      : 'bg-sand text-ink/70 hover:bg-line'
                }`}
              >
                Repeat {repeat ? 'on' : 'off'}
              </button>
              <a
                href={track.src}
                download
                className={`rounded-full px-2.5 py-1 text-xs transition-colors ${
                  featured ? 'bg-white/10 text-paper hover:bg-white/20' : 'bg-sand text-ink hover:bg-line'
                }`}
              >
                Download
              </a>
            </div>
          </div>
          {track.sheet && track.sheetAudio && (
            <Score file={track.sheet} audio={track.sheetAudio} featured={featured} />
          )}
          {track.notes.kind === 'tab' && track.notes.body && (
            <>
              <p className={`mb-1 text-[11px] tracking-[0.16em] uppercase ${featured ? 'text-paper/50' : 'text-clay'}`}>
                Tab
              </p>
              <pre
                className={`overflow-x-auto font-mono text-[13px] leading-relaxed ${
                  featured ? 'text-paper/90' : 'text-ink'
                }`}
              >
                {track.notes.body}
              </pre>
            </>
          )}
          {track.notes.kind === 'chords' && (
            <>
              <p className={`mb-1 text-[11px] tracking-[0.16em] uppercase ${featured ? 'text-paper/50' : 'text-clay'}`}>
                Chords
              </p>
              <div className="flex gap-8 overflow-x-auto">
                {track.notes.chords.map((chord) => (
                  <div key={chord.name} className="shrink-0">
                    <p className={`mb-2 font-mono text-[13px] ${featured ? 'text-paper' : 'text-ink'}`}>{chord.name}</p>
                    <pre
                      className={`font-mono text-[13px] leading-relaxed ${featured ? 'text-paper/90' : 'text-ink'}`}
                    >
                      {emphasizeASharp(chord.shape)}
                    </pre>
                  </div>
                ))}
              </div>
            </>
          )}
          {missing && (
            <p className={`mt-3 text-xs ${featured ? 'text-amber' : 'text-clay'}`}>
              Audio file not found. Add {track.src.replace('/audio/', '')} to public/audio.
            </p>
          )}
        </div>
      )}
    </article>
  )
}

function PlayButton({
  featured,
  playing,
  onPlay,
  label,
}: {
  featured?: boolean
  playing: boolean
  onPlay: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={playing ? `Pause ${label}` : `Play ${label}`}
      className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors ${
        featured ? 'bg-paper text-ink hover:bg-paper/80' : 'bg-ink text-paper hover:bg-clay'
      }`}
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
    </button>
  )
}

function Score({ file, audio, featured }: { file: string; audio: string; featured?: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<alphaTab.AlphaTabApi | null>(null)
  const [scorePlaying, setScorePlaying] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let disposed = false
    let api: alphaTab.AlphaTabApi | null = null

    api = new alphaTab.AlphaTabApi(host, {
      core: {
        tracks: [1],
        enableLazyLoading: false,
        useWorkers: false,
        // the bundled script lives in /assets, so the default font path 404s
        fontDirectory: '/font/',
      },
      display: {
        staveProfile: alphaTab.StaveProfile.Default,
        stretchForce: 1.8,
        justifyLastSystem: true,
        padding: [35, 0],
      },
      player: {
        playerMode: alphaTab.PlayerMode.EnabledBackingTrack,
        enableCursor: true,
        scrollMode: alphaTab.ScrollMode.Off,
      },
    })
    apiRef.current = api

    api.scoreLoaded.on((score) => {
      score.title = ''
      score.subTitle = ''
      score.music = ''
      score.words = ''
      score.stylesheet.globalDisplayTuning = false
      score.stylesheet.singleTrackTrackNamePolicy = alphaTab.model.TrackNamePolicy.Hidden
      score.stylesheet.multiTrackTrackNamePolicy = alphaTab.model.TrackNamePolicy.Hidden

      // part 1 declares 5 staff lines and 6 tunings, so its fret numbers sit on the
      // wrong strings. part 2 is a real 6-string tab with the same pitches, so show
      // both staves from that part. its clef is TAB only; the octave mark matches
      // how the notation part is written.
      const tab = score.tracks[1]
      if (tab) {
        for (const staff of tab.staves) {
          staff.showStandardNotation = true
          staff.showTablature = true
          for (const bar of staff.bars) {
            bar.clefOttava = 3
          }
        }
      }
    })
    api.playerReady.on(() => {
      if (!disposed) setReady(true)
    })
    api.playerStateChanged.on((args) => {
      if (!disposed) setScorePlaying(args.state === 1)
    })

    async function load() {
      const [scoreResponse, audioResponse] = await Promise.all([fetch(`${file}?t=${Date.now()}`), fetch(audio)])
      if (!scoreResponse.ok || !audioResponse.ok || disposed || !api) return

      const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(await scoreResponse.arrayBuffer()))
      const backingTrack = new alphaTab.model.BackingTrack()
      backingTrack.rawAudioFile = new Uint8Array(await audioResponse.arrayBuffer())
      score.backingTrack = backingTrack
      score.applyFlatSyncPoints([
        { barIndex: 0, barPosition: 0, barOccurence: 0, millisecondOffset: 0 },
      ])

      if (disposed) return
      api.load(score, [1])
    }

    load()

    return () => {
      disposed = true
      api?.destroy()
      apiRef.current = null
    }
  }, [file, audio])

  function toggleScore() {
    const api = apiRef.current
    if (!api) return
    if (scorePlaying) {
      api.pause()
      return
    }
    api.play()
  }

  return (
    <div>
      <p className={`text-[11px] tracking-[0.16em] uppercase ${featured ? 'text-paper/50' : 'text-clay'}`}>Score</p>
      <button
        type="button"
        onClick={toggleScore}
        disabled={!ready}
        className={`mb-1 inline-flex items-center gap-1.5 text-xs transition-colors disabled:opacity-40 ${
          featured ? 'text-amber hover:text-paper' : 'text-clay hover:text-ink'
        }`}
      >
        {scorePlaying ? <PauseIcon /> : <PlayIcon />}
        {scorePlaying ? 'Pause' : 'Follow along'}
      </button>
      <div ref={hostRef} className="score overflow-x-auto bg-paper [&_svg]:mx-auto [&_svg]:block" />
    </div>
  )
}

function emphasizeASharp(text: string) {
  return text.split(/(A#)/).map((part, index) =>
    part === 'A#' ? <strong key={index}>{part}</strong> : <span key={index}>{part}</span>,
  )
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const whole = Math.floor(seconds)
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  return `${minutes}:${rest.toString().padStart(2, '0')}`
}

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M3.5 2.2v9.6L12 7 3.5 2.2z" fill="currentColor" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M3.2 2h2.4v10H3.2V2zm5.2 0h2.4v10H8.4V2z" fill="currentColor" />
    </svg>
  )
}

export default App
