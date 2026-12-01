import { project } from './project'
import type { Project } from './project'

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'
export type Hand = 'left' | 'right' | 'both'

export type Song = {
  id: string
  title: string
  description: string
  available: boolean
  tags: string[]
  difficulty: Difficulty
  hand: Hand
  project: Project | null
  cover: 'track-1' | 'track-2'
}

export const songs: Song[] = [
  {
    id: 'track-1',
    title: 'Track 1',
    description: 'Learn each riff on its own, then play it over the backing track.',
    available: true,
    tags: ['pentatonic', 'arpeggio'],
    difficulty: 'intermediate',
    hand: 'both',
    project,
    cover: 'track-1',
  },
  {
    id: 'track-2',
    title: 'Track 2',
    description: 'Coming soon.',
    available: false,
    tags: ['pentatonic'],
    difficulty: 'beginner',
    hand: 'right',
    project: null,
    cover: 'track-2',
  },
]

export const allTags = [...new Set(songs.flatMap((song) => song.tags))].sort()
export const difficulties: Difficulty[] = ['beginner', 'intermediate', 'advanced']
export const hands: Hand[] = ['left', 'right', 'both']
