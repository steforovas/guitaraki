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
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)

    return () => {
      audio.pause()
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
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

  function toggleRepeat() {
    const next = !repeat
    setRepeat(next)
    if (audioRef.current) audioRef.current.loop = next
  }

  return (
    <main className="mx-auto min-h-svh max-w-xl px-5 py-10 sm:py-16">
      <header className="mb-10">
        <p className="text-xs font-medium tracking-[0.18em] text-clay uppercase">Project</p>
        <h1 className="font-display mt-2 text-4xl leading-none text-ink">{project.title}</h1>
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
  onOpen,
  onPlay,
  onRepeat,
}: TrackCardProps) {
  return (
    <article
      className={
        featured
          ? 'overflow-hidden rounded-2xl bg-ink text-paper'
          : 'overflow-hidden rounded-2xl border border-line bg-paper'
      }
    >
      <div className="flex items-center gap-3 p-3 sm:p-4">
        <PlayButton featured={featured} playing={playing} onPlay={onPlay} label={track.title} />
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <span className="flex items-baseline justify-between gap-3">
            <span className="font-display text-lg leading-tight">{track.title}</span>
            {featured && (
              <span className="shrink-0 text-[11px] tracking-[0.16em] text-amber uppercase">Backing</span>
            )}
          </span>
          <span className={`mt-0.5 block text-sm ${featured ? 'text-paper/65' : 'text-ink/60'}`}>
            {track.description}
          </span>
        </button>
      </div>

      {open && (
        <div className={`border-t px-4 pt-3 pb-4 ${featured ? 'border-white/10' : 'border-line'}`}>
          <div className="mb-3 flex items-center justify-between">
            <p className={`text-[11px] tracking-[0.16em] uppercase ${featured ? 'text-paper/50' : 'text-clay'}`}>
              {track.notes.kind === 'tab' ? 'Tab' : 'Chords'}
            </p>
            <button
              type="button"
              onClick={onRepeat}
              aria-pressed={repeat}
              className={`rounded-full px-2.5 py-1 text-xs ${
                repeat
                  ? featured
                    ? 'bg-amber text-ink'
                    : 'bg-ink text-paper'
                  : featured
                    ? 'bg-white/10 text-paper/80'
                    : 'bg-sand text-ink/70'
              }`}
            >
              Repeat {repeat ? 'on' : 'off'}
            </button>
          </div>
          <pre
            className={`overflow-x-auto font-mono text-[13px] leading-relaxed ${
              featured ? 'text-paper/90' : 'text-ink'
            }`}
          >
            {track.notes.body}
          </pre>
          {missing && (
            <p className={`mt-3 text-xs ${featured ? 'text-amber' : 'text-clay'}`}>
              Audio file not found. Add {track.src.replace('/audio/', '')} to public/audio.
            </p>
          )}
          {active && !missing && playing && (
            <p className={`mt-3 text-xs ${featured ? 'text-paper/45' : 'text-ink/45'}`}>
              {playing ? 'Playing' : 'Paused'}
              {repeat ? ' · loops' : ''}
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
      className={`grid size-11 shrink-0 place-items-center rounded-full ${
        featured ? 'bg-amber text-ink' : 'bg-ink text-paper'
      }`}
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
    </button>
  )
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
