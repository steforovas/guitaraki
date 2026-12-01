import type { Song } from '../../data/songs'
import { pick } from '../../i18n/messages'
import { difficultyLabel, handLabel, tagLabel } from '../../i18n/labels'
import { useLocale } from '../../i18n/locale'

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
      className={`group flex h-full flex-col rounded-lg border border-line/70 bg-paper p-4 text-left transition-colors duration-200 sm:p-5 ${
        available
          ? 'hover:border-ink/20 hover:bg-paper'
          : 'cursor-default opacity-55'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-lg leading-tight font-semibold text-ink">{pick(locale, song.title)}</h3>
        {!available && (
          <span className="shrink-0 rounded-full bg-ink/8 px-2 py-0.5 text-[11px] tracking-wide text-ink/55">
            {t.soon}
          </span>
        )}
      </div>

      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/55">{pick(locale, song.description)}</p>

      <div className="mt-4 flex flex-wrap gap-1.5">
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
    </button>
  )
}
