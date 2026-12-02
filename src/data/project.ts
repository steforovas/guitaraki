import type { LocalizedString } from '../i18n/messages'

export type Notes =
  | { kind: 'tab'; body: string }
  | { kind: 'chords'; chords: { name: string; shape: string }[] }

export type Track = {
  id: string
  title: LocalizedString
  description: LocalizedString
  src: string
  role: 'backing' | 'riff'
  alternateTuning: boolean
  tuning: string | null
  sheet: string | null
  sheetAudio: string | null
  pdf: string | null
  startsAt: string | null
  tags: string[]
  notes: Notes
}

export type Project = {
  id: string
  title: LocalizedString
  description: LocalizedString
  scorePdf: string | null
  tracks: Track[]
}

const trackRoot = '/tracks/shine-on-you-crazy-rock'

// media files live in public/tracks. paths stay relative to the site root.
export const project: Project = {
  id: 'shine-on-you-crazy-rock',
  title: { en: 'Shine on you crazy rock', el: 'Shine on you crazy rock' },
  description: {
    en: 'A piece in Gm (G minor) for learning the pentatonic. It has a rhythmic backing track and riffs on the pentatonic scale.',
    el: 'Κομμάτι σε Gm (Σολ μινόρε) για εκμάθηση της πεντατονικής. Περιλαμβάνει ρυθμικό backing track και riffs πάνω στην πεντατονική κλίμακα.',
  },
  scorePdf: `${trackRoot}/score/all.pdf`,
  tracks: [
    {
      id: 'backing',
      role: 'backing',
      alternateTuning: false,
      tuning: 'E A D G B E',
      sheet: null,
      sheetAudio: null,
      pdf: null,
      startsAt: null,
      tags: [],
      title: { en: 'Backing track in Gm', el: 'Backing track σε Gm' },
      description: {
        en: 'Two chords: Gm9 and Gm6/9.',
        el: 'Δύο συγχορδίες: Gm9 και Gm6/9.',
      },
      src: `${trackRoot}/audio/backing.mp3`,
      notes: {
        kind: 'chords',
        chords: [
          {
            name: 'Gm9',
            shape: 'E  |-1-\nB  |-3-\nG  |-3-\nD  |-0-\nA  |-0-\nE  |-3-',
          },
          {
            name: 'Gm6/9',
            shape: 'E  |-0-\nB  |-3-\nG  |-3-\nD  |-0-\nA  |-0-\nE  |-3-',
          },
        ],
      },
    },
    {
      id: 'riff-1',
      role: 'riff',
      alternateTuning: false,
      tuning: 'E A D G B E',
      sheet: `${trackRoot}/score/riff-1.mxl`,
      sheetAudio: `${trackRoot}/audio/riff-1-trimmed.mp3`,
      pdf: `${trackRoot}/score/riff-1.pdf`,
      startsAt: '0:08',
      tags: ['pentatonic'],
      title: { en: 'Riff 1', el: 'Riff 1' },
      description: { en: '', el: '' },
      src: `${trackRoot}/audio/riff-1.mp3`,
      notes: {
        kind: 'tab',
        body: '',
      },
    },
    {
      id: 'riff-2',
      role: 'riff',
      alternateTuning: false,
      tuning: 'E A D G B E',
      sheet: `${trackRoot}/score/riff-2.mxl`,
      sheetAudio: `${trackRoot}/audio/riff-2-trimmed.mp3`,
      pdf: `${trackRoot}/score/riff-2.pdf`,
      startsAt: '0:10',
      tags: ['arpeggio'],
      title: { en: 'Riff 2', el: 'Riff 2' },
      description: { en: '', el: '' },
      src: `${trackRoot}/audio/riff-2.mp3`,
      notes: {
        kind: 'tab',
        body: '',
      },
    },
    {
      id: 'riff-3',
      role: 'riff',
      alternateTuning: false,
      tuning: 'E A D G B E',
      sheet: `${trackRoot}/score/riff-3.mxl`,
      sheetAudio: null,
      pdf: `${trackRoot}/score/riff-3.pdf`,
      startsAt: '0:10',
      tags: ['arpeggio', 'mini-barre'],
      title: { en: 'Riff 3', el: 'Riff 3' },
      description: {
        en: 'Arpeggio on the lower strings, with a mini barre at the 3rd position.',
        el: 'Άρπισμα στις κάτω χορδές, με μικρό μπαρέ στην 3η θέση.',
      },
      src: `${trackRoot}/audio/riff-3.mp3`,
      notes: {
        kind: 'tab',
        body: '',
      },
    },
    {
      id: 'riff-4',
      role: 'riff',
      alternateTuning: false,
      tuning: 'E A D G B E',
      sheet: `${trackRoot}/score/riff-4.mxl`,
      sheetAudio: null,
      pdf: `${trackRoot}/score/riff-4.pdf`,
      startsAt: '0:10',
      tags: ['pentatonic'],
      title: { en: 'Riff 4', el: 'Riff 4' },
      description: {
        en: 'Practice pull-offs and slides on the last notes of the riff.',
        el: 'Εξάσκηση στο pull και slide στις τελευταίες νότες του riff.',
      },
      src: `${trackRoot}/audio/riff-4.mp3`,
      notes: {
        kind: 'tab',
        body: '',
      },
    },
    {
      id: 'riff-5',
      role: 'riff',
      alternateTuning: false,
      tuning: 'E A D G B E',
      sheet: `${trackRoot}/score/riff-5.mxl`,
      sheetAudio: null,
      pdf: `${trackRoot}/score/riff-5.pdf`,
      startsAt: '0:10',
      tags: ['pentatonic'],
      title: { en: 'Riff 5', el: 'Riff 5' },
      description: {
        en: 'A variation of riff 4, but one octave higher.',
        el: 'Παραλλαγή του riff 4 αλλά μια οκτάβα ψηλότερα.',
      },
      src: `${trackRoot}/audio/riff-5.mp3`,
      notes: {
        kind: 'tab',
        body: '',
      },
    },
  ],
}
