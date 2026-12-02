import type { Song } from '../../data/songs'
import { pick } from '../../i18n/messages'
import { tagLabel } from '../../i18n/labels'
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
        <div className="flex min-w-0 items-center gap-2.5">
          <img src={song.image} alt="" className="size-12 shrink-0 rounded-md object-cover" />
          <h3 className="font-display text-lg leading-tight font-semibold text-ink">{pick(locale, song.title)}</h3>
        </div>
        {!available && (
          <span className="shrink-0 rounded-full bg-ink/8 px-2 py-0.5 text-[11px] tracking-wide text-ink/55">
            {t.soon}
          </span>
        )}
      </div>

      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/55">{pick(locale, song.shortDescription)}</p>

      <p className="mt-4 flex flex-wrap gap-x-2 gap-y-1 text-xs text-ink/45">
        <span>#{song.key}</span>
        {song.tags.map((tag) => (
          <span key={tag}>#{tagLabel(t, tag)}</span>
        ))}
      </p>
    </button>
  )
}
