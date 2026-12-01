import { useMemo, useState } from 'react'
import {
  allTags,
  difficulties,
  hands,
  songs,
  type Difficulty,
  type Hand,
  type Song,
} from '../../data/songs'
import { difficultyLabel, handLabel, tagLabel } from '../../i18n/labels'
import { useLocale } from '../../i18n/locale'
import { SongCard } from './SongCard'
import { SongDetail } from './SongDetail'

export function PracticeView() {
  const { locale, t } = useLocale()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [activeDifficulties, setActiveDifficulties] = useState<Difficulty[]>([])
  const [activeHands, setActiveHands] = useState<Hand[]>([])

  const selected = songs.find((song) => song.id === selectedId && song.available && song.project)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return songs.filter((song) => {
      if (needle) {
        const localizedTags = song.tags.map((tag) => tagLabel(t, tag)).join(' ')
        const haystack = `${song.title.en} ${song.title.el} ${song.tags.join(' ')} ${localizedTags}`.toLowerCase()
        if (!haystack.includes(needle)) return false
      }
      if (activeTags.length > 0 && !activeTags.every((tag) => song.tags.includes(tag))) return false
      if (activeDifficulties.length > 0 && !activeDifficulties.includes(song.difficulty)) return false
      if (activeHands.length > 0 && !activeHands.includes(song.hand)) return false
      return true
    })
  }, [query, activeTags, activeDifficulties, activeHands, t])

  function toggleTag(tag: string) {
    setActiveTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]))
  }

  function toggleDifficulty(value: Difficulty) {
    setActiveDifficulties((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    )
  }

  function toggleHand(value: Hand) {
    setActiveHands((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    )
  }

  function clearFilters() {
    setQuery('')
    setActiveTags([])
    setActiveDifficulties([])
    setActiveHands([])
  }

  const hasFilters =
    query.trim().length > 0 || activeTags.length > 0 || activeDifficulties.length > 0 || activeHands.length > 0

  if (selected?.project) {
    return (
      <div className="animate-fade-in">
        <SongDetail project={selected.project} onBack={() => setSelectedId(null)} />
      </div>
    )
  }

  return (
    <div className="animate-fade-in">
      <header className="mb-6">
        <p className="text-xs font-medium tracking-[0.18em] text-clay uppercase">{t.practiceEyebrow}</p>
        <h1 className="font-display mt-2 text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
          {t.songs}
        </h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink/70">{t.practiceIntro}</p>
      </header>

      <div className="mb-6 space-y-3">
        <label className="block">
          <span className="sr-only">{t.searchLabel}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-md border border-line/80 bg-paper/80 px-3 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-ink/25 focus:bg-paper"
          />
        </label>

        <div className="flex flex-wrap gap-1.5">
          {allTags.map((tag) => (
            <FilterChip
              key={tag}
              label={tagLabel(t, tag)}
              active={activeTags.includes(tag)}
              onClick={() => toggleTag(tag)}
            />
          ))}
          {difficulties.map((value) => (
            <FilterChip
              key={value}
              label={difficultyLabel(t, value)}
              active={activeDifficulties.includes(value)}
              onClick={() => toggleDifficulty(value)}
            />
          ))}
          {hands.map((value) => (
            <FilterChip
              key={value}
              label={handLabel(t, value)}
              active={activeHands.includes(value)}
              onClick={() => toggleHand(value)}
            />
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-full px-2.5 py-1 text-[11px] tracking-wide text-ink/55 transition-colors hover:text-ink"
            >
              {t.clear}
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-ink/50">{t.noSongs}</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((song) => (
            <SongCard key={`${song.id}-${locale}`} song={song} onSelect={(next: Song) => setSelectedId(next.id)} />
          ))}
        </div>
      )}
    </div>
  )
}

function FilterChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-2.5 py-1 text-[11px] tracking-wide transition-colors ${
        active ? 'bg-ink text-paper' : 'bg-transparent text-ink/55 ring-1 ring-line/80 hover:text-ink hover:ring-ink/25'
      }`}
    >
      {label}
    </button>
  )
}
