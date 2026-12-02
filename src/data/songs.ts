import { project } from './project'
import type { Project } from './project'
import type { LocalizedString } from '../i18n/messages'

export type Song = {
  id: string
  title: LocalizedString
  description: LocalizedString
  available: boolean
  tags: string[]
  project: Project | null
}

export const songs: Song[] = [
  {
    id: 'shine-on-you-crazy-rock',
    title: { en: 'Shine on you crazy rock', el: 'Shine on you crazy rock' },
    description: {
      en: 'A Pink Floyd-style piece for practicing the G minor (Gm) pentatonic. It includes riffs and a rhythmic backing track.',
      el: 'Κομμάτι σε ύφος Pink Floyd για εξάσκηση στη Σολ μινόρε (Gm) πεντατονική. Περιλαμβάνει riffs και ρυθμικό backing track.',
    },
    available: true,
    tags: ['pentatonic', 'arpeggio'],
    project,
  },
  {
    id: 'track-2',
    title: { en: 'People are lazy', el: 'People are lazy' },
    description: {
      en: 'A piece in Gm for learning the chromatic and minor scales.',
      el: 'Κομμάτι σε Gm για εκμάθηση της χρωματικής και της μινόρε κλίμακας.',
    },
    available: false,
    tags: ['chromatic', 'minor'],
    project: null,
  },
]

export const allTags = [...new Set(songs.flatMap((song) => song.tags))].sort()
