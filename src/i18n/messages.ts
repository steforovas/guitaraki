export type Locale = 'en' | 'el'

export type LocalizedString = { en: string; el: string }

export const messages = {
  en: {
    tagline: 'a simple way to learn music',
    theory: 'Theory',
    practice: 'Practice',
    tools: 'Tools',
    mainNav: 'Main',
    language: 'Language',

    theoryEyebrow: 'Theory',
    subjects: 'Subjects',
    subjectsNav: 'Subjects',

    practiceEyebrow: 'Practice',
    songs: 'Songs',
    searchLabel: 'Search songs and tags',
    searchPlaceholder: 'Search songs or tags',
    clear: 'Clear',
    noSongs: 'No songs match these filters.',
    soon: 'Soon',

    songEyebrow: 'Song',
    allSongs: 'All songs',
    riffs: 'Riffs',

    tuning: 'Tuning',
    repeatOn: 'Repeat on',
    repeatOff: 'Repeat off',
    download: 'Download',
    downloadAll: 'Download all',
    downloadSong: 'Song',
    downloadScore: 'Score',
    tab: 'Tab',
    chords: 'Chords',
    score: 'Score',
    pause: 'Pause',
    followAlong: 'Follow along',
    playing: 'playing',
    paused: 'paused',
    onRepeat: 'on repeat',
    startsAt: 'Starts at',
    playbackPosition: 'Playback position',
    playTrack: 'Play',
    pauseTrack: 'Pause',
    audioMissing: 'Audio file not found. Add {file} to public/tracks.',

    metronome: 'Metronome',
    bpm: 'BPM',
    playMetronome: 'Start metronome',
    pauseMetronome: 'Stop metronome',

    tagPentatonic: 'pentatonic',
    tagArpeggio: 'arpeggio',
    tagChromatic: 'chromatic',
    tagMinor: 'minor',
    tagStandard: 'standard',
    tagAlternate: 'alternate',
    tagMiniBarre: 'mini-barre',
  },
  el: {
    tagline: 'ένας απλός τρόπος να μάθεις μουσική',
    theory: 'Θεωρία',
    practice: 'Εξάσκηση',
    tools: 'Εργαλεία',
    mainNav: 'Κύριο μενού',
    language: 'Γλώσσα',

    theoryEyebrow: 'Θεωρία',
    subjects: 'Θέματα',
    subjectsNav: 'Θέματα',

    practiceEyebrow: 'Εξάσκηση',
    songs: 'Κομμάτια',
    searchLabel: 'Αναζήτηση κομματιών και ετικετών',
    searchPlaceholder: 'Αναζήτηση κομματιών ή ετικετών',
    clear: 'Καθαρισμός',
    noSongs: 'Κανένα κομμάτι δεν ταιριάζει με αυτά τα φίλτρα.',
    soon: 'Σύντομα',

    songEyebrow: 'Κομμάτι',
    allSongs: 'Όλα τα κομμάτια',
    riffs: 'Riff',

    tuning: 'Κούρδισμα',
    repeatOn: 'Επανάληψη ενεργή',
    repeatOff: 'Επανάληψη ανενεργή',
    download: 'Λήψη',
    downloadAll: 'Λήψη όλων',
    downloadSong: 'Κομμάτι',
    downloadScore: 'Παρτιτούρα',
    tab: 'Ταμπλατούρα',
    chords: 'Συγχορδίες',
    score: 'Παρτιτούρα',
    pause: 'Παύση',
    followAlong: 'Ακολούθησε',
    playing: 'παίζει',
    paused: 'σε παύση',
    onRepeat: 'σε επανάληψη',
    startsAt: 'Ξεκινάει στο',
    playbackPosition: 'Θέση αναπαραγωγής',
    playTrack: 'Αναπαραγωγή',
    pauseTrack: 'Παύση',
    audioMissing: 'Το αρχείο ήχου δεν βρέθηκε. Πρόσθεσε το {file} στο public/tracks.',

    metronome: 'Μετρονόμος',
    bpm: 'BPM',
    playMetronome: 'Εκκίνηση μετρονόμου',
    pauseMetronome: 'Διακοπή μετρονόμου',

    tagPentatonic: 'πεντατονική',
    tagArpeggio: 'άρπισμα',
    tagChromatic: 'χρωματική',
    tagMinor: 'μινόρε',
    tagStandard: 'standard',
    tagAlternate: 'εναλλακτικό',
    tagMiniBarre: 'μικρο-μπαρέ',
  },
} as const

export type Messages = (typeof messages)[Locale]

export function pick(locale: Locale, value: LocalizedString) {
  return value[locale]
}
