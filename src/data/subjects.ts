import type { LocalizedString } from '../i18n/messages'

export type Subject = {
  id: string
  title: LocalizedString
  body: LocalizedString
  relatedTags: string[]
}

export const subjects: Subject[] = [
  {
    id: 'tuning',
    title: { en: 'Tuning', el: 'Κούρδισμα' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'notes',
    title: { en: 'Notes', el: 'Νότες' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'guitar',
    title: { en: 'Guitar', el: 'Κιθάρα' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'body-posture',
    title: { en: 'Body posture', el: 'Στάση του σώματος' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'right-hand',
    title: { en: 'Right hand', el: 'Δεξί χέρι' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'left-hand',
    title: { en: 'Left hand', el: 'Αριστερό χέρι' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'major-minor-scales',
    title: { en: 'Major / Minor scales', el: 'Κλίμακες Ματζόρε / Μινόρε' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'pentatonic',
    title: { en: 'Pentatonic', el: 'Πεντατονική' },
    body: { en: '', el: '' },
    relatedTags: ['pentatonic'],
  },
  {
    id: 'chords',
    title: { en: 'Chords', el: 'Συγχορδίες' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'alternate-tunings',
    title: { en: 'Alternate tunings', el: 'Εναλλακτικά κουρδίσματα' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
]
