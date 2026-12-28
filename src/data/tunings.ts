import type { LocalizedString } from '../i18n/messages'

export type TuningNote = {
  note: string
  octave: number
  midi: number
}

export type Tuning = {
  id: string
  title: LocalizedString
  notes: TuningNote[]
}

export const tunings: Tuning[] = [
  {
    id: 'standard',
    title: { en: 'Standard', el: 'Standard' },
    notes: [
      { note: 'E', octave: 2, midi: 40 },
      { note: 'A', octave: 2, midi: 45 },
      { note: 'D', octave: 3, midi: 50 },
      { note: 'G', octave: 3, midi: 55 },
      { note: 'B', octave: 3, midi: 59 },
      { note: 'E', octave: 4, midi: 64 },
    ],
  },
]
