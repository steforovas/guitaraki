export const noteColors = {
  C: 'bg-c',
  D: 'bg-d',
  E: 'bg-e',
  F: 'bg-f',
  G: 'bg-g',
  A: 'bg-a',
  B: 'bg-b',
} as const

export type NoteName = keyof typeof noteColors

const notes = Object.keys(noteColors) as NoteName[]

export function rootFromKey(key: string): NoteName {
  const root = key.trim().charAt(0).toUpperCase() as NoteName
  if (!notes.includes(root)) return 'C'
  return root
}

export function noteColorClass(key: string) {
  return noteColors[rootFromKey(key)]
}
