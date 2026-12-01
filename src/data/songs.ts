import { project } from './project'
import type { Project } from './project'
import type { LocalizedString } from '../i18n/messages'

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'
export type Hand = 'left' | 'right' | 'both'

export type Song = {
  id: string
  title: LocalizedString
  description: LocalizedString
  available: boolean
  tags: string[]
  difficulty: Difficulty
  hand: Hand
  project: Project | null
}

export const songs: Song[] = [
  {
    id: 'track-1',
    title: { en: 'Shine on you crazy rock', el: 'Shine on you crazy rock' },
    description: {
      en: 'A piece in Gm (G minor) for learning the pentatonic. It has a rhythmic backing track and riffs on the pentatonic scale.',
      el: 'Κομμάτι σε Gm (Σολ μινόρε) για εκμάθηση της πεντατονικής. Περιλαμβάνει ρυθμικό backing track και riffs πάνω στην πεντατονική κλίμακα.',
    },
    available: true,
    tags: ['pentatonic', 'arpeggio'],
    difficulty: 'intermediate',
    hand: 'both',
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
    difficulty: 'beginner',
    hand: 'right',
    project: null,
  },
]

export const allTags = [...new Set(songs.flatMap((song) => song.tags))].sort()
export const difficulties: Difficulty[] = ['beginner', 'intermediate', 'advanced']
export const hands: Hand[] = ['left', 'right', 'both']
