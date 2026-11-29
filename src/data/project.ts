export type NoteKind = 'tab' | 'chords'

export type Track = {
  id: string
  title: string
  description: string
  src: string
  role: 'backing' | 'riff'
  notes: {
    kind: NoteKind
    body: string
  }
}

export type Project = {
  id: string
  title: string
  description: string
  tracks: Track[]
}

// drop matching wav files in public/audio. paths stay relative to the site root.
export const project: Project = {
  id: 'blues-in-a',
  title: 'Blues in A',
  description: 'A slow shuffle. Learn each riff on its own, then play it over the band.',
  tracks: [
    {
      id: 'backing',
      role: 'backing',
      title: 'Full band',
      description: 'The whole tune, no lead guitar.',
      src: '/audio/backing.wav',
      notes: {
        kind: 'chords',
        body: 'A7  |  D7  |  A7  |  A7\nD7  |  D7  |  A7  |  A7\nE7  |  D7  |  A7  |  E7',
      },
    },
    {
      id: 'intro',
      role: 'riff',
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
      title: 'Ending',
      description: 'The last hit. Stop with the band.',
      src: '/audio/ending.wav',
      notes: {
        kind: 'chords',
        body: 'A7   ·   ·   ·\n(hold, then stop together)',
      },
    },
  ],
}
