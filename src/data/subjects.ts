import type { LocalizedString } from '../i18n/messages'

export type Subject = {
  id: string
  title: LocalizedString
  body: LocalizedString
  relatedTags: string[]
}

export const subjects: Subject[] = [
  {
    id: 'kourdisma',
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
    id: 'kithara',
    title: { en: 'Guitar', el: 'Κιθάρα' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'stasi',
    title: { en: 'Body posture', el: 'Στάση του σώματος' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'dexi-xeri',
    title: { en: 'Right hand', el: 'Δεξί χέρι' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'aristero-xeri',
    title: { en: 'Left hand', el: 'Αριστερό χέρι' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'klimakes',
    title: { en: 'Major / Minor scales', el: 'Κλίμακες Ματζόρε / Μινόρε' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'pentatoniki',
    title: { en: 'Pentatonic', el: 'Πεντατονική' },
    body: { en: '', el: '' },
    relatedTags: ['pentatonic'],
  },
  {
    id: 'sygxordies',
    title: { en: 'Chords', el: 'Συγχορδίες' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'enallaktika-kourdismata',
    title: { en: 'Alternate tunings', el: 'Εναλλακτικά κουρδίσματα' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
]
