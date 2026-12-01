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
    body: {
      en: 'Tuning is the foundation of every practice session. Start from the sixth string and work up one by one, listening carefully for whether each note sits cleanly. Good tuning makes chords sound full and helps riffs lock together.',
      el: 'Το κούρδισμα είναι η βάση για κάθε εξάσκηση. Ξεκίνα από την έκτη χορδή και ανέβα μία-μία, ακούγοντας προσεκτικά αν κάθε νότα «κάθεται» καθαρά. Ένα καλό κούρδισμα κάνει τις συγχορδίες να ακούγονται γεμάτες και τα riff να κλειδώνουν μεταξύ τους.',
    },
    relatedTags: [],
  },
  {
    id: 'notes',
    title: { en: 'Notes', el: 'Νότες' },
    body: {
      en: 'Notes are the sounds that organize music. On the guitar, each fret raises the pitch by a half step. Learn the open-string names first, then how they repeat along the fretboard. With a little practice, notes become a guide instead of an obstacle.',
      el: 'Οι νότες είναι οι ήχοι που οργανώνουν τη μουσική. Στην κιθάρα κάθε τάστο ανεβάζει τον ήχο κατά μισό τόνο. Μάθε πρώτα τα ονόματα στις ανοιχτές χορδές και μετά πώς επαναλαμβάνονται πάνω στη ταστιέρα. Με λίγη εξάσκηση, οι νότες γίνονται οδηγός αντί για εμπόδιο.',
    },
    relatedTags: [],
  },
  {
    id: 'kithara',
    title: { en: 'Guitar', el: 'Κιθάρα' },
    body: {
      en: 'The guitar is an instrument with six strings, a body, and a fretboard. Hold it comfortably, with the thumb behind the neck and a relaxed fretting hand. Small changes in posture make a big difference to tone and endurance. Start simple, listen, and build rhythm day by day.',
      el: 'Η κιθάρα είναι ένα όργανο με έξι χορδές, σώμα και ταστιέρα. Κράτα την άνετα, με τον αντίχειρα πίσω από τον λαιμό και το χέρι χαλαρό. Μικρές αλλαγές στη στάση κάνουν μεγάλη διαφορά στον ήχο και στην αντοχή σου. Ξεκίνα απλά, άκουσε, και χτίσε ρυθμό μέρα με τη μέρα.',
    },
    relatedTags: [],
  },
]
