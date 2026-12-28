import { project } from './project'
import type { Project } from './project'
import type { LocalizedString } from '../i18n/messages'

export type Song = {
  id: string
  title: LocalizedString
  shortDescription: LocalizedString
  longDescription: LocalizedString
  key: string
  available: boolean
  tags: string[]
  project: Project | null
}

export const songs: Song[] = [
  {
    id: 'backing-track-in-gm',
    title: { en: 'Backing track in Gm', el: 'Backing track σε Gm' },
    shortDescription: {
      en: 'A piece for practicing the G minor (Gm) pentatonic. It includes riffs and a rhythmic backing track.',
      el: 'Κομμάτι για εξάσκηση στη Σολ μινόρε (Gm) πεντατονική. Περιλαμβάνει riffs και ρυθμικό backing track.',
    },
    longDescription: {
      en: 'A piece for practicing the G minor (Gm) pentatonic. It includes riffs and a rhythmic backing track.',
      el: 'Κομμάτι για εξάσκηση στη Σολ μινόρε (Gm) πεντατονική. Περιλαμβάνει riffs και ρυθμικό backing track.',
    },
    key: 'Gm',
    available: true,
    tags: ['pentatonic', 'arpeggio'],
    project,
  },
]

export const allTags = [...new Set(songs.flatMap((song) => song.tags))].sort()
