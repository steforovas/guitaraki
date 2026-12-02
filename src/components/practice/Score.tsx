import * as alphaTab from '@coderline/alphatab'
import { useEffect, useRef, useState } from 'react'
import { useLocale } from '../../i18n/locale'
import { PauseIcon, PlayIcon } from '../icons'

export function Score({ file, audio, featured }: { file: string; audio: string | null; featured?: boolean }) {
  const { t } = useLocale()
  const hostRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<alphaTab.AlphaTabApi | null>(null)
  const [scorePlaying, setScorePlaying] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let disposed = false
    let api: alphaTab.AlphaTabApi | null = null

    api = new alphaTab.AlphaTabApi(host, {
      core: {
        tracks: [1],
        enableLazyLoading: false,
        useWorkers: false,
        // the bundled script lives in /assets, so the default font path 404s
        fontDirectory: '/font/',
      },
      display: {
        staveProfile: alphaTab.StaveProfile.Default,
        stretchForce: 1.8,
        justifyLastSystem: true,
        barsPerRow: 8,
        // room under the tab so rhythm beams and the lowest staff line are not clipped
        padding: [35, 0, 35, 8],
        lastNotationStaffPaddingBottom: 14,
        lastSystemPaddingBottom: 16,
      },
      player: {
        playerMode: audio ? alphaTab.PlayerMode.EnabledBackingTrack : alphaTab.PlayerMode.Disabled,
        enableCursor: true,
        scrollMode: alphaTab.ScrollMode.Off,
      },
    })
    apiRef.current = api

    api.scoreLoaded.on((score) => {
      score.title = ''
      score.subTitle = ''
      score.artist = ''
      score.album = ''
      score.music = ''
      score.words = ''
      score.tab = ''
      score.instructions = ''
      score.notices = ''
      score.copyright = ''
      score.stylesheet.globalDisplayTuning = false
      score.stylesheet.singleTrackTrackNamePolicy = alphaTab.model.TrackNamePolicy.Hidden
      score.stylesheet.multiTrackTrackNamePolicy = alphaTab.model.TrackNamePolicy.Hidden

      // older exports put a broken 5-line staff in part 1 and the real tab in part 2.
      // part 2 is tab only, so show notation on it too. the octave mark matches the
      // written guitar clef. a single part already contains both staves.
      const tab = score.tracks[1]
      if (!tab) return

      for (const staff of tab.staves) {
        staff.showStandardNotation = true
        staff.showTablature = true
        for (const bar of staff.bars) {
          bar.clefOttava = 3
        }
      }
    })
    api.playerReady.on(() => {
      if (!disposed) setReady(true)
    })
    api.playerStateChanged.on((args) => {
      if (!disposed) setScorePlaying(args.state === 1)
    })

    async function load() {
      const scoreResponse = await fetch(`${file}?t=${Date.now()}`)
      if (!scoreResponse.ok || disposed || !api) return

      const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(await scoreResponse.arrayBuffer()))
      if (audio) {
        const audioResponse = await fetch(audio)
        if (!audioResponse.ok || disposed || !api) return
        const backingTrack = new alphaTab.model.BackingTrack()
        backingTrack.rawAudioFile = new Uint8Array(await audioResponse.arrayBuffer())
        score.backingTrack = backingTrack
        score.applyFlatSyncPoints([{ barIndex: 0, barPosition: 0, barOccurence: 0, millisecondOffset: 0 }])
      }

      if (disposed) return
      const trackIndex = score.tracks.length > 1 ? 1 : 0
      api.load(score, [trackIndex])
    }

    load()

    return () => {
      disposed = true
      api?.destroy()
      apiRef.current = null
    }
  }, [file, audio])

  function toggleScore() {
    const api = apiRef.current
    if (!api) return
    if (scorePlaying) {
      api.pause()
      return
    }
    api.play()
  }

  return (
    <div>
      <p className={`text-[11px] tracking-[0.16em] uppercase ${featured ? 'text-paper/50' : 'text-clay'}`}>{t.score}</p>
      {audio && (
        <button
          type="button"
          onClick={toggleScore}
          disabled={!ready}
          className={`mb-1 inline-flex items-center gap-1.5 text-xs transition-colors disabled:opacity-40 ${
            featured ? 'text-amber hover:text-paper' : 'text-clay hover:text-ink'
          }`}
        >
          {scorePlaying ? <PauseIcon /> : <PlayIcon />}
          {scorePlaying ? t.pause : t.followAlong}
        </button>
      )}
      <div ref={hostRef} className="score overflow-x-auto bg-paper [&_svg]:mx-auto [&_svg]:block" />
    </div>
  )
}
