import { noteColorClass } from '../../lib/noteColors'

type KeyCoverProps = {
  songKey: string
  size: 'card' | 'detail'
}

export function KeyCover({ songKey, size }: KeyCoverProps) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-md font-display font-semibold text-paper ${noteColorClass(songKey)} ${
        size === 'detail' ? 'size-14 text-sm' : 'size-12 text-xs'
      }`}
    >
      {songKey}
    </div>
  )
}
