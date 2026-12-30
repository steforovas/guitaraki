import type { LocalizedString } from '../i18n/messages'

export type SubjectTopic = {
  id: string
  title: LocalizedString
  body: LocalizedString
  relatedTags: string[]
}

export type Subject = {
  id: string
  title: LocalizedString
  body: LocalizedString
  relatedTags: string[]
  topics?: SubjectTopic[]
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
    topics: [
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
    ],
  },
  {
    id: 'scales',
    title: { en: 'Scales', el: 'Κλίμακες' },
    body: { en: '', el: '' },
    relatedTags: [],
    topics: [
      {
        id: 'major',
        title: { en: 'Major', el: 'Ματζόρε' },
        body: { en: '', el: '' },
        relatedTags: [],
      },
      {
        id: 'minor',
        title: { en: 'Minor', el: 'Μινόρε' },
        body: { en: '', el: '' },
        relatedTags: ['minor'],
      },
      {
        id: 'pentatonic',
        title: { en: 'Pentatonic', el: 'Πεντατονική' },
        body: { en: '', el: '' },
        relatedTags: ['pentatonic'],
      },
      {
        id: 'chromatic',
        title: { en: 'Chromatic', el: 'Χρωματική' },
        body: { en: '', el: '' },
        relatedTags: ['chromatic'],
      },
    ],
  },
  {
    id: 'chords',
    title: { en: 'Chords', el: 'Συγχορδίες' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'rhythm',
    title: { en: 'Rhythm', el: 'Ρυθμός' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'alternate-tunings',
    title: { en: 'Alternate tunings', el: 'Εναλλακτικά κουρδίσματα' },
    body: { en: '', el: '' },
    relatedTags: [],
  },
  {
    id: 'recording',
    title: { en: 'Recording', el: 'Ηχογράφηση' },
    body: { en: '', el: '' },
    relatedTags: [],
    topics: [
      {
        id: 'recording',
        title: { en: 'Recording', el: 'Ηχογράφηση' },
        body: { en: '', el: '' },
        relatedTags: [],
      },
      {
        id: 'mixing',
        title: { en: 'Mixing', el: 'Mixing' },
        body: { en: '', el: '' },
        relatedTags: [],
      },
      {
        id: 'mastering',
        title: { en: 'Mastering', el: 'Mastering' },
        body: { en: '', el: '' },
        relatedTags: [],
      },
    ],
  },
]
