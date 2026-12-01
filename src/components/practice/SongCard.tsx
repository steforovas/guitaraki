import type { Song } from '../../data/songs'
import { Track1Cover, Track2Cover } from './covers'

type SongCardProps = {
  song: Song
  onSelect: (song: Song) => void
}

export function SongCard({ song, onSelect }: SongCardProps) {
  const available = song.available

  return (
    <button
      type="button"
      disabled={!available}
      onClick={() => {
        if (!available) return
        onSelect(song)
      }}
      className={`group text-left transition-transform duration-200 ease-out ${
        available ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default opacity-55'
      }`}
    >
      <div className="relative overflow-hidden rounded-md shadow-sm ring-1 ring-ink/5 transition-shadow duration-200 group-hover:shadow-md group-hover:ring-ink/10">
        <div className="aspect-square">
          {song.cover === 'track-1' ? <Track1Cover /> : <Track2Cover />}
        </div>
        {!available && (
          <span className="absolute top-2 right-2 rounded-full bg-ink/70 px-2 py-0.5 text-[11px] tracking-wide text-paper">
            Soon
          </span>
        )}
      </div>
      <div className="mt-3 px-0.5">
        <h3 className="font-display text-lg leading-tight font-semibold text-ink">{song.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-ink/60">{song.description}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {song.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-clay/12 px-2 py-0.5 text-[11px] tracking-wide text-clay">
              {tag}
            </span>
          ))}
          <span className="rounded-full bg-sea/12 px-2 py-0.5 text-[11px] tracking-wide text-sea">{song.difficulty}</span>
          <span className="rounded-full bg-ink/8 px-2 py-0.5 text-[11px] tracking-wide text-ink/70">{song.hand}</span>
        </div>
      </div>
    </button>
  )
}
