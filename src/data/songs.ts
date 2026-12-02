import { project } from './project'
import type { Project } from './project'
import type { LocalizedString } from '../i18n/messages'

export type Song = {
  id: string
  title: LocalizedString
  shortDescription: LocalizedString
  longDescription: LocalizedString
  image: string
  key: string
  available: boolean
  tags: string[]
  project: Project | null
}

export const songs: Song[] = [
  {
    id: 'shine-on-you-crazy-rock',
    title: { en: 'Shine on you crazy rock', el: 'Shine on you crazy rock' },
    shortDescription: {
      en: 'A Pink Floyd-style piece for practicing the G minor (Gm) pentatonic. It includes riffs and a rhythmic backing track.',
      el: 'Κομμάτι σε ύφος Pink Floyd για εξάσκηση στη Σολ μινόρε (Gm) πεντατονική. Περιλαμβάνει riffs και ρυθμικό backing track.',
    },
    longDescription: {
      en: 'A Pink Floyd-style piece for practicing the G minor (Gm) pentatonic. It includes riffs and a rhythmic backing track.',
      el: 'Κομμάτι σε ύφος Pink Floyd για εξάσκηση στη Σολ μινόρε (Gm) πεντατονική. Περιλαμβάνει riffs και ρυθμικό backing track.',
    },
    image: '/covers/wish-you-were-here.jpg',
    key: 'Gm',
    available: true,
    tags: ['pentatonic', 'arpeggio'],
    project,
  },
  {
    id: 'track-2',
    title: { en: 'People are lazy', el: 'People are lazy' },
    shortDescription: {
      en: 'An arrangement of The Doors’ “People Are Strange” in G minor (Gm), for practicing the chromatic and minor scales.',
      el: 'Διασκευή του «People Are Strange» των The Doors σε Σολ μινόρε (Gm), για εξάσκηση στη χρωματική και στη μινόρε κλίμακα.',
    },
    longDescription: {
      en: 'An arrangement of The Doors’ “People Are Strange” in G minor (Gm), for practicing the chromatic and minor scales. In the backing track, the first guitar plays the opening melody with arpeggios and then keeps the rhythm with power chords. The second guitar plays solo phrases based on the two scales.',
      el: 'Διασκευή του «People Are Strange» των The Doors σε Σολ μινόρε (Gm), για εξάσκηση στη χρωματική και στη μινόρε κλίμακα. Στο backing track, η πρώτη κιθάρα παίζει την εισαγωγική μελωδία με αρπίσματα και στη συνέχεια κρατά τον ρυθμό με power chords. Η δεύτερη κιθάρα παίζει σόλο φράσεις βασισμένες στις δύο κλίμακες.',
    },
    image: '/covers/strange-days.jpg',
    key: 'Gm',
    available: false,
    tags: ['chromatic', 'minor'],
    project: null,
  },
]

export const allTags = [...new Set(songs.flatMap((song) => song.tags))].sort()
