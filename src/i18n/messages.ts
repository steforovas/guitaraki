export type Locale = 'en' | 'el'

export type LocalizedString = { en: string; el: string }

export const messages = {
  en: {
    tagline: 'a simple way to learn music',
    theory: 'Theory',
    practice: 'Practice',
    mainNav: 'Main',
    language: 'Language',

    theoryEyebrow: 'Theory',
    subjects: 'Subjects',
    theoryIntro: 'Short lessons that later unlock related songs in Practice.',
    subjectsNav: 'Subjects',

    practiceEyebrow: 'Practice',
    songs: 'Songs',
    practiceIntro: 'Pick a song, learn the pieces, then play along.',
    searchLabel: 'Search songs and tags',
    searchPlaceholder: 'Search songs or tags',
    clear: 'Clear',
    noSongs: 'No songs match these filters.',
    soon: 'Soon',

    songEyebrow: 'Song',
    allSongs: 'All songs',
    riffs: 'Riffs',

    tuning: 'Tuning',
    alternateTuning: 'Alternated tuning',
    repeatOn: 'Repeat on',
    repeatOff: 'Repeat off',
    download: 'Download',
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
    audioMissing: 'Audio file not found. Add {file} to public/audio.',

    tagPentatonic: 'pentatonic',
    tagArpeggio: 'arpeggio',
    difficultyBeginner: 'beginner',
    difficultyIntermediate: 'intermediate',
    difficultyAdvanced: 'advanced',
    handLeft: 'left',
    handRight: 'right',
    handBoth: 'both',
  },
  el: {
    tagline: 'ένας απλός τρόπος να μάθεις μουσική',
    theory: 'Θεωρία',
    practice: 'Εξάσκηση',
    mainNav: 'Κύριο μενού',
    language: 'Γλώσσα',

    theoryEyebrow: 'Θεωρία',
    subjects: 'Θέματα',
    theoryIntro: 'Σύντομα μαθήματα που αργότερα ξεκλειδώνουν σχετικά κομμάτια στην Εξάσκηση.',
    subjectsNav: 'Θέματα',

    practiceEyebrow: 'Εξάσκηση',
    songs: 'Κομμάτια',
    practiceIntro: 'Διάλεξε ένα κομμάτι, μάθε τα μέρη και παίξε μαζί.',
    searchLabel: 'Αναζήτηση κομματιών και ετικετών',
    searchPlaceholder: 'Αναζήτηση κομματιών ή ετικετών',
    clear: 'Καθαρισμός',
    noSongs: 'Κανένα κομμάτι δεν ταιριάζει με αυτά τα φίλτρα.',
    soon: 'Σύντομα',

    songEyebrow: 'Κομμάτι',
    allSongs: 'Όλα τα κομμάτια',
    riffs: 'Riff',

    tuning: 'Κούρδισμα',
    alternateTuning: 'Εναλλακτικό κούρδισμα',
    repeatOn: 'Επανάληψη ενεργή',
    repeatOff: 'Επανάληψη ανενεργή',
    download: 'Λήψη',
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
    audioMissing: 'Το αρχείο ήχου δεν βρέθηκε. Πρόσθεσε το {file} στο public/audio.',

    tagPentatonic: 'πεντατονική',
    tagArpeggio: 'αρπέζιο',
    difficultyBeginner: 'αρχάριο',
    difficultyIntermediate: 'μεσαίο',
    difficultyAdvanced: 'προχωρημένο',
    handLeft: 'αριστερό',
    handRight: 'δεξί',
    handBoth: 'και τα δύο',
  },
} as const

export type Messages = (typeof messages)[Locale]

export function pick(locale: Locale, value: LocalizedString) {
  return value[locale]
}
