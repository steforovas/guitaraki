import type { Song } from '../../data/songs'
import { pick } from '../../i18n/messages'
import { difficultyLabel, handLabel, tagLabel } from '../../i18n/labels'
import { useLocale } from '../../i18n/locale'
import { Track1Cover, Track2Cover } from './covers'

type SongCardProps = {
  song: Song
  onSelect: (song: Song) => void
}

export function SongCard({ song, onSelect }: SongCardProps) {
  const { locale, t } = useLocale()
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
      <div className="relative overflow-hidden rounded-lg ring-1 ring-ink/4 transition-[box-shadow,transform] duration-200 group-hover:ring-ink/8 group-hover:shadow-[0_8px_24px_rgb(26_24_22/6%)]">
        <div className="aspect-square">
          {song.cover === 'track-1' ? <Track1Cover /> : <Track2Cover />}
        </div>
        {!available && (
          <span className="absolute top-2 right-2 rounded-full bg-ink/55 px-2 py-0.5 text-[11px] tracking-wide text-paper">
            {t.soon}
          </span>
        )}
      </div>
      <div className="mt-3 px-0.5">
        <h3 className="font-display text-lg leading-tight font-semibold text-ink">{pick(locale, song.title)}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-ink/50">{pick(locale, song.description)}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {song.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-clay/8 px-2 py-0.5 text-[11px] tracking-wide text-clay/90">
              {tagLabel(t, tag)}
            </span>
          ))}
          <span className="rounded-full bg-sea/8 px-2 py-0.5 text-[11px] tracking-wide text-sea/90">
            {difficultyLabel(t, song.difficulty)}
          </span>
          <span className="rounded-full bg-ink/4 px-2 py-0.5 text-[11px] tracking-wide text-ink/55">
            {handLabel(t, song.hand)}
          </span>
        </div>
      </div>
    </button>
  )
}
