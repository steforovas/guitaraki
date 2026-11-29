export type Notes =
  | { kind: 'tab'; body: string }
  | { kind: 'chords'; chords: { name: string; shape: string }[] }

export type Track = {
  id: string
  title: string
  description: string
  src: string
  role: 'backing' | 'riff'
  alternateTuning: boolean
  tuning: string | null
  notes: Notes
}

export type Project = {
  id: string
  title: string
  description: string
  tracks: Track[]
}

// audio files live in public/audio. paths stay relative to the site root.
export const project: Project = {
  id: 'track-1',
  title: 'Track 1',
  description: 'Learn each riff on its own, then play it over the backing track.',
  tracks: [
    {
      id: 'backing',
      role: 'backing',
      alternateTuning: true,
      tuning: 'E A# G D A E',
      title: 'backing',
      description: 'Two chords: Gm6/9 and Gm9.',
      src: '/audio/track-1/backing.mp3',
      notes: {
        kind: 'chords',
        chords: [
          {
            name: 'Gm6/9',
            shape: 'E  |-1-\nA# |-0-\nG  |-0-\nD  |-0-\nA  |-0-\nE  |-3-',
          },
          {
            name: 'Gm9',
            shape: 'E  |-0-\nA# |-0-\nG  |-0-\nD  |-0-\nA  |-0-\nE  |-3-',
          },
        ],
      },
    },
    {
      id: 'intro',
      role: 'riff',
      alternateTuning: false,
      tuning: null,
      title: 'Intro lick',
      description: 'Opens the tune. Two bars, then the band comes in.',
      src: '/audio/intro.wav',
      notes: {
        kind: 'tab',
        body: 'e|--5--5--8--5--------|\nB|--------------8--5--|\nG|--------------------|\nD|--------------------|',
      },
    },
    {
      id: 'verse',
      role: 'riff',
      alternateTuning: false,
      tuning: null,
      title: 'Verse rhythm',
      description: 'The shuffle you play under the verse.',
      src: '/audio/verse.wav',
      notes: {
        kind: 'tab',
        body: 'e|--------------------|\nB|--------------------|\nG|--6--6--7--6--5--6--|\nD|--5--5--5--5--5--5--|',
      },
    },
    {
      id: 'turnaround',
      role: 'riff',
      alternateTuning: false,
      tuning: null,
      title: 'Turnaround',
      description: 'Last two bars of the form. Lands back on A.',
      src: '/audio/turnaround.wav',
      notes: {
        kind: 'tab',
        body: 'e|--5--3--0-----------|\nB|-----------3--1--0--|\nG|--------------------|\nD|--------------------|',
      },
    },
    {
      id: 'chorus',
      role: 'riff',
      alternateTuning: false,
      tuning: null,
      title: 'Chorus hook',
      description: 'The line everyone sings. Keep it short.',
      src: '/audio/chorus.wav',
      notes: {
        kind: 'tab',
        body: 'e|--8--8--5--3--5--3--|\nB|--------------------|\nG|--------------------|\nD|--------------------|',
      },
    },
    {
      id: 'solo',
      role: 'riff',
      alternateTuning: false,
      tuning: null,
      title: 'Solo phrase',
      description: 'One phrase from the solo. Repeat it until it sits in time.',
      src: '/audio/solo.wav',
      notes: {
        kind: 'tab',
        body: 'e|--------5--8--5-----|\nB|--5--8-----------8--|\nG|--------------------|\nD|--------------------|',
      },
    },
    {
      id: 'ending',
      role: 'riff',
      alternateTuning: false,
      tuning: null,
      title: 'Ending',
      description: 'The last hit. Stop with the band.',
      src: '/audio/ending.wav',
      notes: {
        kind: 'chords',
        chords: [{ name: 'A7', shape: 'hold, then stop together' }],
      },
    },
  ],
}
