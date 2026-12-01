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
      en: 'Learn each riff on its own, then play it over the backing track.',
      el: 'Μάθε κάθε riff χωριστά και μετά παίξ’ το πάνω στο backing track.',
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
    description: { en: 'Coming soon.', el: 'Έρχεται σύντομα.' },
    available: false,
    tags: ['pentatonic'],
    difficulty: 'beginner',
    hand: 'right',
    project: null,
  },
]

export const allTags = [...new Set(songs.flatMap((song) => song.tags))].sort()
export const difficulties: Difficulty[] = ['beginner', 'intermediate', 'advanced']
export const hands: Hand[] = ['left', 'right', 'both']
