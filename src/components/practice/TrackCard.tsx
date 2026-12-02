import { useEffect, useRef, useState } from 'react'
import type { Track } from '../../data/project'
import { pick } from '../../i18n/messages'
import { tagLabel } from '../../i18n/labels'
import { useLocale } from '../../i18n/locale'
import { emphasizeASharp, formatTime, parseTime } from '../../lib/format'
import { PauseIcon, PlayIcon } from '../icons'
import { Score } from './Score'

type TrackCardProps = {
  track: Track
  featured?: boolean
  active: boolean
  playing: boolean
  repeat: boolean
  missing: boolean
  currentTime: number
  duration: number
  onSeek: (time: number) => void
  onPlay: () => void
  onPlayFrom: (time: number) => void
  onRepeat: () => void
}

export function TrackCard({
  track,
  featured,
  active,
  playing,
  repeat,
  missing,
  currentTime,
  duration,
  onSeek,
  onPlay,
  onPlayFrom,
  onRepeat,
}: TrackCardProps) {
  const { locale, t } = useLocale()
  const [knownDuration, setKnownDuration] = useState(0)
  const title = pick(locale, track.title)
  const description = pick(locale, track.description).trim()
  const startsAtSeconds = track.startsAt ? parseTime(track.startsAt) : null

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
        <PlayButton featured={featured} playing={playing} onPlay={onPlay} label={title} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-tight">{title}</p>
          {description && (
            <p className={`mt-1 text-sm leading-relaxed ${featured ? 'text-paper/65' : 'text-ink/60'}`}>
              {description}
            </p>
          )}
          {track.startsAt && startsAtSeconds !== null && (
            <p className={`mt-1 text-xs ${featured ? 'text-paper/55' : 'text-ink/50'}`}>
              {t.startsAt}{' '}
              <button
                type="button"
                onClick={() => onPlayFrom(startsAtSeconds)}
                aria-label={`${t.playTrack} ${title} ${track.startsAt}`}
                className={`font-semibold underline-offset-2 hover:underline ${
                  featured ? 'text-paper/80' : 'text-ink/75'
                }`}
              >
                {track.startsAt}
              </button>
            </p>
          )}
        </div>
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
            aria-label={t.playbackPosition}
            onChange={(event) => {
              if (!active) return
              onSeek(Number(event.target.value))
            }}
            className={`block w-full ${featured ? 'accent-paper' : 'accent-ink'}`}
          />
          <p className={`mt-1.5 text-xs ${featured ? 'text-paper/55' : 'text-ink/50'}`}>
            {formatTime(shownTime)} / {formatTime(shownDuration)}
            {active && (playing ? ` · ${t.playing}` : ` · ${t.paused}`)}
            {active && repeat ? ` · ${t.onRepeat}` : ''}
          </p>
          {track.tags.length > 0 && (
            <p className={`mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-xs ${featured ? 'text-paper/45' : 'text-ink/45'}`}>
              {track.tags.map((tag) => (
                <span key={tag}>#{tagLabel(t, tag)}</span>
              ))}
            </p>
          )}
        </div>
      )}

      {missing && track.tags.length > 0 && (
        <div className="px-4 pb-3">
          <p className={`flex flex-wrap gap-x-2 gap-y-1 text-xs ${featured ? 'text-paper/45' : 'text-ink/45'}`}>
            {track.tags.map((tag) => (
              <span key={tag}>#{tagLabel(t, tag)}</span>
            ))}
          </p>
        </div>
      )}

      <div className={`border-t px-4 pt-2 pb-4 ${featured ? 'border-white/10' : 'border-line'}`}>
        <div className="mb-2 flex items-start justify-between gap-3">
          {track.tuning ? (
            <p className="min-w-0">
              <span className={`block text-[11px] tracking-[0.16em] uppercase ${featured ? 'text-amber' : 'text-clay'}`}>
                {t.tuning}
              </span>
              <span className={`mt-0.5 block font-mono text-sm tracking-wide ${featured ? 'text-paper' : 'text-ink'}`}>
                {emphasizeASharp(track.tuning)}
              </span>
              <span className={`mt-1 block text-xs ${featured ? 'text-paper/45' : 'text-ink/45'}`}>
                #{tagLabel(t, track.alternateTuning ? 'alternate' : 'standard')}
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
              {repeat ? t.repeatOn : t.repeatOff}
            </button>
            <DownloadMenu track={track} featured={featured} />
          </div>
        </div>
        {track.sheet && <Score file={track.sheet} audio={track.sheetAudio} featured={featured} />}
        {track.notes.kind === 'tab' && track.notes.body && (
          <>
            <p className={`mb-1 text-[11px] tracking-[0.16em] uppercase ${featured ? 'text-paper/50' : 'text-clay'}`}>
              {t.tab}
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
            <p className={`mb-1 text-[11px] tracking-[0.16em] uppercase ${featured ? 'text-amber' : 'text-clay'}`}>
              {t.chords}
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
            {t.audioMissing.replace('{file}', track.src.replace('/tracks/', ''))}
          </p>
        )}
      </div>
    </article>
  )
}

function DownloadMenu({ track, featured }: { track: Track; featured?: boolean }) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonClass = `inline-flex items-center rounded-full px-2.5 py-1 text-xs transition-colors ${
    featured ? 'bg-white/10 text-paper hover:bg-white/20' : 'bg-sand text-ink hover:bg-line'
  }`

  useEffect(() => {
    if (!open) return

    function onPointer(event: PointerEvent) {
      if (rootRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
    }

    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!track.pdf) {
    return (
      <a href={track.src} download className={buttonClass}>
        {t.download}
      </a>
    )
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
        className={buttonClass}
      >
        {t.download}
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="ml-1">
          <path
            d="M2 3.5 5 6.5 8 3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute top-full right-0 z-20 mt-1 min-w-28 rounded-md border border-line bg-paper py-1">
          <a
            role="menuitem"
            href={track.src}
            download
            onClick={() => setOpen(false)}
            className="block px-3 py-1.5 text-xs text-ink hover:bg-sand"
          >
            {t.downloadSong}
          </a>
          <a
            role="menuitem"
            href={track.pdf}
            download
            onClick={() => setOpen(false)}
            className="block px-3 py-1.5 text-xs text-ink hover:bg-sand"
          >
            {t.downloadScore}
          </a>
        </div>
      )}
    </div>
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
  const { t } = useLocale()

  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={playing ? `${t.pauseTrack} ${label}` : `${t.playTrack} ${label}`}
      className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors ${
        featured ? 'bg-paper text-ink hover:bg-paper/80' : 'bg-ink text-paper hover:bg-clay'
      }`}
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
    </button>
  )
}
