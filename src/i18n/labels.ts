import type { Hand } from '../data/songs'
import type { Messages } from './messages'

export function tagLabel(t: Messages, tag: string) {
  if (tag === 'pentatonic') return t.tagPentatonic
  if (tag === 'arpeggio') return t.tagArpeggio
  if (tag === 'chromatic') return t.tagChromatic
  if (tag === 'minor') return t.tagMinor
  return tag
}

export function handLabel(t: Messages, value: Hand) {
  if (value === 'left') return t.handLeft
  if (value === 'right') return t.handRight
  return t.handBoth
}
