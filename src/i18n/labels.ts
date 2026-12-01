import type { Messages } from './messages'

export function tagLabel(t: Messages, tag: string) {
  if (tag === 'pentatonic') return t.tagPentatonic
  if (tag === 'arpeggio') return t.tagArpeggio
  if (tag === 'chromatic') return t.tagChromatic
  if (tag === 'minor') return t.tagMinor
  if (tag === 'standard') return t.tagStandard
  if (tag === 'alternate') return t.tagAlternate
  if (tag === 'mini-barre') return t.tagMiniBarre
  return tag
}
