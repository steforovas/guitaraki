import { useState } from 'react'
import { songs, type Song } from '../../data/songs'
import { useLocale } from '../../i18n/locale'
import { SongCard } from './SongCard'
import { SongDetail } from './SongDetail'

export function PracticeView() {
  const { locale, t } = useLocale()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selected = songs.find((song) => song.id === selectedId && song.available && song.project)

  return (
    <div>
      {selected?.project ? (
        <div className="animate-fade-in">
          <SongDetail
            project={selected.project}
            description={selected.longDescription}
            image={selected.image}
            songKey={selected.key}
            onBack={() => setSelectedId(null)}
          />
        </div>
      ) : (
        <div className="animate-fade-in">
          <header className="mb-6 md:mb-8">
            <h1 className="font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
              {t.songs}
            </h1>
          </header>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            {songs.map((song) => (
              <SongCard key={`${song.id}-${locale}`} song={song} onSelect={(next: Song) => setSelectedId(next.id)} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
