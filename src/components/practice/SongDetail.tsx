import { useEffect, useRef, useState } from 'react'
import type { Project, Track } from '../../data/project'
import { pick, type LocalizedString } from '../../i18n/messages'
import { useLocale } from '../../i18n/locale'
import { BackIcon } from '../icons'
import { TrackCard } from './TrackCard'

type SongDetailProps = {
  project: Project
  description: LocalizedString
  image: string
  songKey: string
  onBack: () => void
}

export function SongDetail({ project, description, image, songKey, onBack }: SongDetailProps) {
  const { locale, t } = useLocale()
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const backing = project.tracks.find((track) => track.role === 'backing')
  const riffs = project.tracks.filter((track) => track.role === 'riff')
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

  function startTrack(track: Track, time = 0) {
    const audio = audioRef.current
    if (!audio) return

    setMissingId(null)
    audio.src = track.src
    audio.loop = repeat
    setCurrentTime(time)
    setDuration(0)
    activeIdRef.current = track.id
    setActiveId(track.id)

    const seekThenPlay = () => {
      audio.currentTime = time
      setCurrentTime(time)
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

    if (audio.readyState >= 1) {
      seekThenPlay()
      return
    }

    audio.addEventListener('loadedmetadata', seekThenPlay, { once: true })
  }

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

    startTrack(track)
  }

  function playFrom(track: Track, time: number) {
    const audio = audioRef.current
    if (!audio) return

    if (activeId === track.id) {
      audio.currentTime = time
      setCurrentTime(time)
      if (!playing) {
        setMissingId(null)
        audio.play().catch(() => setMissingId(track.id))
        setPlaying(true)
      }
      return
    }

    startTrack(track, time)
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
    <div>
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink/70 transition-colors hover:text-ink"
      >
        <BackIcon />
        {t.allSongs}
      </button>

      <header className="mb-8">
        <div className="flex items-center gap-3">
          <img src={image} alt="" className="size-14 shrink-0 rounded-md object-cover" />
          <h1 className="font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
            {pick(locale, project.title)}
          </h1>
        </div>
        <p className="mt-3 text-xs text-ink/45">#{songKey}</p>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink/65">{pick(locale, description)}</p>
      </header>

      {backing && (
        <section className="mb-8">
          <TrackCard
            track={backing}
            featured
            active={activeId === backing.id}
            playing={playing && activeId === backing.id}
            repeat={repeat}
            missing={missingId === backing.id}
            currentTime={currentTime}
            duration={duration}
            onSeek={seek}
            onPlay={() => togglePlay(backing)}
            onPlayFrom={(time) => playFrom(backing, time)}
            onRepeat={toggleRepeat}
          />
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-xs font-medium tracking-[0.18em] text-clay uppercase">{t.riffs}</h2>
          {project.scorePdf && (
            <a
              href={project.scorePdf}
              download
              className="inline-flex items-center rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-ink transition-colors hover:border-ink/40"
            >
              {t.downloadAll}
            </a>
          )}
        </div>
        <ul className="flex flex-col gap-2">
          {riffs.map((track) => (
            <li key={track.id}>
              <TrackCard
                track={track}
                active={activeId === track.id}
                playing={playing && activeId === track.id}
                repeat={repeat}
                missing={missingId === track.id}
                currentTime={currentTime}
                duration={duration}
                onSeek={seek}
                onPlay={() => togglePlay(track)}
                onPlayFrom={(time) => playFrom(track, time)}
                onRepeat={toggleRepeat}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
