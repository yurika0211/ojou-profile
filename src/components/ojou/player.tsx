import { memo, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { Reveal } from '@/components/ui/reveal'
import { cn, pub } from '@/lib/utils'
import { Bow, SectionTitle } from '@/components/ojou/bits'
import { lineAt, loadLyrics } from '@/components/ojou/lrc'
import { LrcTimer } from '@/components/ojou/lrc-timer'
import type { Lyrics } from '@/components/ojou/lrc'
import { prefersReducedMotion } from '@/fx'
import { profile, songs } from '@/data'

type Song = (typeof songs)[number]
type Mode = 'all' | 'one'

/* ── remembered between visits (this browser only) ── */

const KEY = 'ojou-player'
type Saved = { id?: string; t?: number; mode?: Mode; vol?: number; muted?: boolean }

function readSaved(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}
function writeSaved(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* private mode / storage full: just don't remember */
  }
}

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return '--:--'
  const t = Math.floor(s)
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
const spoken = (s: number) => {
  const t = Math.floor(Number.isFinite(s) ? s : 0)
  return t >= 60 ? `${Math.floor(t / 60)}分${t % 60}秒` : `${t}秒`
}

/** How early a lyric line lights up (s); timeupdate only fires ~4× a second. */
const LEAD = 0.2
/** After the visitor scrolls the lyrics by hand, wait this long before following the song again (ms). */
const HOLD = 3000

export function MusicPlayer() {
  if (songs.length) return <Player list={songs} />
  return import.meta.env.DEV ? <EmptyHint /> : null
}

/* ═══════════ the player ═══════════ */

function Player({ list }: { list: Song[] }) {
  const [saved] = useState(readSaved)
  const first = Math.max(0, list.findIndex((s) => s.id === saved.id))
  const [idx, setIdx] = useState(first)
  const song = list[idx] ?? list[0]

  const audio = useRef<HTMLAudioElement>(null)
  const section = useRef<HTMLElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(saved.id === song.id && saved.t ? saved.t : 0)
  const [dur, setDur] = useState(0)
  const [scrub, setScrub] = useState<number | null>(null)
  const [mode, setMode] = useState<Mode>(saved.mode === 'one' ? 'one' : 'all')
  const [vol, setVol] = useState(typeof saved.vol === 'number' ? Math.min(1, Math.max(0, saved.vol)) : 0.8)
  const [muted, setMuted] = useState(!!saved.muted)
  const [broken, setBroken] = useState(false)
  const [lyrics, setLyrics] = useState<LyricsState>({ state: 'none' })
  const [seen, setSeen] = useState(false)
  const [inView, setInView] = useState(false)
  const [started, setStarted] = useState(false)
  const [miniClosed, setMiniClosed] = useState(false)
  const [durs, setDurs] = useState<Record<string, number | 'missing'>>({})
  // dev only: the 打轴 tool (lrc-timer.tsx), and a reload of the lyrics after it saves
  const [timing, setTiming] = useState(false)
  const [lrcRev, setLrcRev] = useState(0)
  const [lrcNote, setLrcNote] = useState<string | null>(null)

  /** Where to pick up once the saved song's length is known. */
  const resume = useRef<number | null>(saved.id === song.id && saved.t ? saved.t : null)
  const wantPlay = useRef(false)
  const dragging = useRef(false)
  const lastSave = useRef(0)
  const modeRef = useRef(mode)
  modeRef.current = mode
  const songRef = useRef(song)
  songRef.current = song

  const save = () => {
    const a = audio.current
    lastSave.current = Date.now()
    writeSaved({
      id: songRef.current.id,
      t: resume.current ?? (a ? a.currentTime : 0),
      mode: modeRef.current,
      vol: a ? a.volume : undefined,
      muted: a ? a.muted : undefined,
    })
  }

  const start = () => {
    const a = audio.current
    if (!a) return
    a.play().catch(() => {
      /* blocked or the file is missing (the error event shows that) */
    })
  }

  const go = (i: number, play: boolean) => {
    const n = (i + list.length) % list.length
    resume.current = null
    setScrub(null)
    if (n === idx) {
      const a = audio.current
      if (a) a.currentTime = 0
      setTime(0)
      if (play) start()
      return
    }
    wantPlay.current = play
    setBroken(false)
    setTime(0)
    setDur(0)
    setIdx(n)
  }

  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) {
      if (broken) {
        // try the file again (maybe it was added since)
        setBroken(false)
        a.load()
      }
      start()
    } else a.pause()
  }
  const prev = () => {
    const a = audio.current
    if (a && a.currentTime > 3) {
      a.currentTime = 0
      return
    }
    go(idx - 1, playing)
  }
  const next = () => go(idx + 1, playing)
  const seek = (t: number) => {
    const a = audio.current
    if (!a || !Number.isFinite(t)) return
    resume.current = null
    a.currentTime = Math.max(0, Math.min(t, a.duration || t))
    setTime(a.currentTime)
  }

  // a new song: its src has just been swapped in
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    save()
    if (wantPlay.current) {
      wantPlay.current = false
      start()
    }
  }, [idx])

  // volume lives on the element; keep it in sync with the slider
  useEffect(() => {
    const a = audio.current
    if (!a) return
    a.volume = vol
    a.muted = muted
  }, [vol, muted])

  // remember the mode right away, and the spot when the tab goes away
  useEffect(() => {
    save()
  }, [mode])
  useEffect(() => {
    const away = () => save()
    const hidden = () => document.visibilityState === 'hidden' && save()
    window.addEventListener('pagehide', away)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', away)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])

  // lyrics for the current song
  useEffect(() => {
    if (!song.lrc) {
      setLyrics({ state: 'none' })
      return
    }
    const ctrl = new AbortController()
    setLyrics({ state: 'loading' })
    loadLyrics(pub(song.lrc) + (lrcRev ? `?v=${lrcRev}` : ''), ctrl.signal)
      .then((data) => setLyrics(data ? { state: 'ok', data } : { state: 'missing' }))
      .catch(() => !ctrl.signal.aborted && setLyrics({ state: 'missing' }))
    return () => ctrl.abort()
  }, [song.lrc, lrcRev])

  // another song: leave the 打轴 tool
  useEffect(() => {
    setTiming(false)
    setLrcNote(null)
  }, [idx])

  // on screen? (loads metadata only once someone scrolls here; drives the mini player)
  useEffect(() => {
    const el = section.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting)
      if (e.isIntersecting) setSeen(true)
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // song lengths for the list, read from each file's header once the section is seen
  useEffect(() => {
    if (!seen) return
    const probes = list.map((s) => {
      const a = new Audio()
      a.preload = 'metadata'
      const done = (v: number | 'missing') => {
        setDurs((d) => ({ ...d, [s.id]: v }))
        a.onloadedmetadata = a.onerror = null
        a.removeAttribute('src')
        a.load()
      }
      a.onloadedmetadata = () => done(a.duration)
      a.onerror = () => done('missing')
      a.src = pub(s.src)
      return a
    })
    return () =>
      probes.forEach((a) => {
        a.onloadedmetadata = a.onerror = null
        a.removeAttribute('src')
        a.load()
      })
  }, [seen, list])

  // lock screen / headset / browser media controls
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const art = song.cover || profile.avatar
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title,
      artist: song.artist,
      album: 'Mowwaa 的魔王城',
      artwork: [{ src: new URL(pub(art), location.href).href }],
    })
  }, [song])
  const actions = useRef({ toggle, prev, next, seek, start })
  actions.current = { toggle, prev, next, seek, start }
  // stable, so the lyrics list only re-renders when the line changes
  const [seekLine] = useState(() => (t: number) => {
    actions.current.seek(t)
    if (audio.current?.paused) actions.current.start()
  })
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    const a = () => audio.current
    const set = (k: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(k, fn)
      } catch {
        /* not supported here */
      }
    }
    set('play', () => a()?.paused && actions.current.toggle())
    set('pause', () => a()?.pause())
    set('previoustrack', () => actions.current.prev())
    set('nexttrack', () => actions.current.next())
    set('seekto', (d) => d.seekTime != null && actions.current.seek(d.seekTime))
    set('seekbackward', (d) => actions.current.seek((a()?.currentTime ?? 0) - (d.seekOffset || 10)))
    set('seekforward', (d) => actions.current.seek((a()?.currentTime ?? 0) + (d.seekOffset || 10)))
    return () => {
      for (const k of ['play', 'pause', 'previoustrack', 'nexttrack', 'seekto', 'seekbackward', 'seekforward'] as const) set(k, null)
    }
  }, [])
  const position = () => {
    const a = audio.current
    if (!a || !('mediaSession' in navigator) || !Number.isFinite(a.duration)) return
    try {
      navigator.mediaSession.setPositionState({ duration: a.duration, position: Math.min(a.currentTime, a.duration), playbackRate: a.playbackRate })
    } catch {
      /* ignore */
    }
  }

  const shown = scrub ?? time
  const synced = lyrics.state === 'ok' && lyrics.data.synced ? lyrics.data.lines : null
  const active = synced ? lineAt(synced, shown + LEAD) : -1
  const nowLine = synced && active >= 0 ? synced[active].text : ''
  const showMini = started && !inView && !miniClosed

  const commit = () => {
    if (scrub != null) seek(scrub)
    dragging.current = false
    setScrub(null)
  }

  return (
    <section ref={section} id="music" aria-labelledby="music-title" className="grid scroll-mt-24 gap-5">
      <SectionTitle id="music-title" icon="music" kicker="playlist">
        魔王的歌单
      </SectionTitle>

      <audio
        ref={audio}
        src={pub(song.src)}
        preload={seen || started ? 'metadata' : 'none'}
        loop={mode === 'one' && !timing}
        onPlay={() => {
          setPlaying(true)
          setStarted(true)
          setMiniClosed(false)
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'
        }}
        onPause={() => {
          setPlaying(false)
          save()
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'
        }}
        onLoadedMetadata={(e) => {
          const a = e.currentTarget
          setDur(a.duration)
          setBroken(false)
          const at = resume.current
          resume.current = null
          if (at != null && at < a.duration - 3) {
            a.currentTime = at
            setTime(at)
          } else if (at != null) setTime(0)
          position()
        }}
        onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDur(e.currentTarget.duration)}
        onTimeUpdate={(e) => {
          if (resume.current != null) return
          setTime(e.currentTarget.currentTime)
          if (Date.now() - lastSave.current > 1000) save()
        }}
        onSeeked={() => {
          save()
          position()
        }}
        // while timing lyrics, stay on this song
        onEnded={() => mode === 'all' && !timing && go(idx + 1, true)}
        onError={() => {
          setBroken(true)
          setPlaying(false)
        }}
        onVolumeChange={() => save()}
      />

      <Reveal from="up">
        <Card bodyClassName="gap-0 p-4 sm:p-6">
          <div className="grid gap-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-8">
            {/* ── the deck ── */}
            <div className="grid content-start gap-4">
              <Turntable playing={playing} cover={song.cover} />

              <div className="grid min-w-0 justify-items-center gap-1 text-center">
                <p className="m-0 flex items-center gap-2 text-[11px] tracking-[0.22em] text-accent uppercase">
                  <Eq on={playing} />
                  <span className="ojou-script">{broken ? 'not found' : playing ? 'now playing' : 'paused'}</span>
                </p>
                <h3 className="ui-head m-0 max-w-full truncate text-[19px] leading-tight" title={song.title}>
                  {song.title}
                </h3>
                <p className="m-0 max-w-full truncate text-[13px] text-mute">{song.artist}</p>
              </div>

              <div className="grid gap-1">
                <input
                  type="range"
                  className="ojou-range"
                  aria-label="播放进度"
                  aria-valuetext={`${spoken(shown)}，共 ${spoken(dur)}`}
                  min={0}
                  max={dur || 0}
                  step={1}
                  value={Math.min(shown, dur || 0)}
                  disabled={!dur}
                  style={{ '--p': dur ? Math.min(1, shown / dur) : 0 } as CSSProperties}
                  onPointerDown={() => (dragging.current = true)}
                  onPointerUp={commit}
                  onPointerCancel={commit}
                  onBlur={() => dragging.current && commit()}
                  onChange={(e) => {
                    const v = Number(e.currentTarget.value)
                    if (dragging.current) setScrub(v)
                    else seek(v)
                  }}
                />
                <div aria-hidden="true" className="flex justify-between text-[12px] text-mute tabular-nums">
                  <span>{fmt(shown)}</span>
                  <span>{dur ? fmt(dur) : '--:--'}</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3">
                <Button size="icon" variant="paper" sfx={false} aria-label="上一首" onClick={prev}>
                  <Skip dir="prev" />
                </Button>
                <Button
                  size="icon"
                  variant="accent"
                  sfx={playing ? false : '♪'}
                  aria-label={playing ? '暂停' : '播放'}
                  onClick={toggle}
                  className="[&>span>span]:size-14"
                >
                  <Icon name={playing ? 'pause' : 'play'} size={26} tone="solid" />
                </Button>
                <Button size="icon" variant="paper" sfx={false} aria-label="下一首" onClick={next}>
                  <Skip dir="next" />
                </Button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  aria-pressed={mode === 'one'}
                  onClick={() => setMode((m) => (m === 'all' ? 'one' : 'all'))}
                  className={cn(
                    'ui-pill ui-border-thin flex shrink-0 cursor-pointer items-center gap-1.5 py-1 pr-3 pl-2 text-[13px] whitespace-nowrap text-ink focus-visible:ui-focus',
                    mode === 'one' ? 'bg-accent-soft' : 'bg-paper hover:bg-canvas',
                  )}
                >
                  <Repeat one={mode === 'one'} />
                  {mode === 'one' ? '单曲循环' : '列表循环'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={muted ? '取消静音' : '静音'}
                    aria-pressed={muted}
                    onClick={() => setMuted((m) => !m)}
                    className="ui-pill grid size-9 cursor-pointer place-items-center text-ink hover:bg-canvas focus-visible:ui-focus"
                  >
                    <Icon name={muted || vol === 0 ? 'mute' : 'volume'} size={20} />
                  </button>
                  <input
                    type="range"
                    className="ojou-range ojou-range-sm w-20 max-sm:hidden"
                    aria-label="音量"
                    aria-valuetext={`${Math.round(vol * 100)}%`}
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : vol}
                    style={{ '--p': muted ? 0 : vol } as CSSProperties}
                    onChange={(e) => {
                      setVol(Number(e.currentTarget.value))
                      setMuted(false)
                    }}
                  />
                </div>
              </div>
            </div>

            {/* ── lyrics + the list ── */}
            <div className="grid min-w-0 content-start gap-4">
              <div className="ui-r ui-border-thin relative overflow-hidden bg-canvas/70 has-focus-visible:ui-focus">
                <span aria-hidden="true" className="ojou-script absolute top-2 left-3 z-10 text-[11px] tracking-[0.2em] text-accent/70 uppercase">
                  lyrics
                </span>
                {import.meta.env.DEV && timing && lyrics.state === 'ok' && song.lrc ? (
                  <LrcTimer
                    song={{ title: song.title, artist: song.artist, lrc: song.lrc }}
                    data={lyrics.data}
                    time={shown}
                    playing={playing}
                    now={() => audio.current?.currentTime ?? 0}
                    seek={seek}
                    play={start}
                    toggle={toggle}
                    onClose={() => setTiming(false)}
                    onSaved={(note) => {
                      setTiming(false)
                      setLrcNote(note)
                      setLrcRev((r) => r + 1)
                    }}
                  />
                ) : (
                  <LyricsPanel
                    key={song.id}
                    lyrics={lyrics}
                    active={active}
                    file={song.lrc}
                    onSeek={seekLine}
                  />
                )}
              </div>

              {import.meta.env.DEV && !timing && lyrics.state === 'ok' && (
                <div className="-mt-2 grid gap-1 text-[12px] text-mute">
                  <p className="m-0 flex flex-wrap items-center gap-x-2">
                    <span>{lyrics.data.synced ? '歌词已经带时间。' : '这首的歌词没有时间，不会滚动。'}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setLrcNote(null)
                        setTiming(true)
                      }}
                      className="cursor-pointer border-0 bg-transparent p-0 text-accent underline underline-offset-2 focus-visible:ui-focus"
                    >
                      {lyrics.data.synced ? '重新打轴' : '打轴，做成会滚动的 lrc'}
                    </button>
                    <span>（只在本机开发时显示）</span>
                  </p>
                  {lrcNote && (
                    <p role="status" className="m-0 text-accent">
                      {lrcNote}
                    </p>
                  )}
                </div>
              )}

              <ol aria-label="歌曲列表" className="m-0 grid list-none gap-1 p-0">
                {list.map((s, i) => {
                  const on = i === idx
                  const d = durs[s.id] ?? (on && dur ? dur : undefined)
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        aria-current={on || undefined}
                        onClick={() => (on ? toggle() : go(i, true))}
                        className={cn(
                          'ui-r grid w-full cursor-pointer grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 border-2 px-3 py-2 text-left text-ink focus-visible:ui-focus',
                          on ? 'border-ink bg-accent-soft/45' : 'border-transparent hover:bg-canvas',
                        )}
                      >
                        <span className="grid place-items-center text-[13px] text-mute tabular-nums">
                          {on && playing ? <Eq on /> : String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="grid min-w-0">
                          <span className={cn('truncate text-[15px] leading-snug', on && 'ui-head text-accent')}>{s.title}</span>
                          <span className="truncate text-[12px] text-mute">{s.artist}</span>
                        </span>
                        <span className="text-[12px] text-mute tabular-nums">
                          {d === 'missing' ? (import.meta.env.DEV ? '缺文件' : '') : d ? fmt(d) : ''}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>

              {broken && (
                <p role="status" className="m-0 flex items-start gap-2 text-[13px] text-accent">
                  <Icon name="warning" size={18} tone="line" className="mt-px shrink-0" />
                  <span>
                    这首歌暂时放不了。
                    {import.meta.env.DEV && (
                      <>
                        {' '}
                        找不到或读不了 <code>public{song.src}</code>，确认文件名和 src/data.ts 里写的一致。
                      </>
                    )}
                  </span>
                </p>
              )}
            </div>
          </div>
        </Card>
      </Reveal>

      {showMini && (
        <MiniPlayer
          song={song}
          line={nowLine}
          playing={playing}
          onToggle={toggle}
          onJump={() => section.current?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'instant' : 'smooth' })}
          onClose={() => {
            audio.current?.pause()
            setMiniClosed(true)
          }}
        />
      )}
    </section>
  )
}

/* ═══════════ lyrics ═══════════ */

type LyricsState = { state: 'none' | 'loading' | 'missing' } | { state: 'ok'; data: Lyrics }

const LyricsPanel = memo(function LyricsPanel({
  lyrics,
  active,
  file,
  onSeek,
}: {
  lyrics: LyricsState
  active: number
  file?: string
  onSeek: (t: number) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const lines = useRef<(HTMLLIElement | null)[]>([])
  // the visitor scrolled the lyrics themselves: leave them be for a moment, then come back
  const hold = useRef(0)
  const touch = () => (hold.current = Date.now())

  useEffect(() => {
    const center = () => {
      const el = box.current
      if (!el) return
      const li = active >= 0 ? lines.current[active] : null
      const top = li ? li.offsetTop + li.offsetHeight / 2 - el.clientHeight / 2 : 0
      el.scrollTo({ top, behavior: prefersReducedMotion() ? 'instant' : 'smooth' })
    }
    const wait = HOLD - (Date.now() - hold.current)
    if (wait <= 0) return center()
    const id = window.setTimeout(center, wait)
    return () => clearTimeout(id)
  }, [active, lyrics])

  const shell = 'relative h-[240px] overflow-x-hidden overflow-y-auto overscroll-contain lg:h-[288px]'
  const fade = '[mask-image:linear-gradient(transparent,#000_20%,#000_80%,transparent)]'

  if (lyrics.state !== 'ok' || !lyrics.data.lines.length) {
    const msg =
      lyrics.state === 'loading' ? '歌词加载中…' : lyrics.state === 'missing' ? '歌词文件没找到' : '这首没有歌词，安静听吧'
    return (
      <div className={cn(shell, 'grid place-items-center p-6 text-center')}>
        <p className="m-0 grid justify-items-center gap-2 text-[14px] text-mute">
          <Icon name="music" size={28} tone="duo" />
          {msg}
          {lyrics.state === 'missing' && import.meta.env.DEV && file && (
            <code className="text-[12px] break-all">public{file}</code>
          )}
        </p>
      </div>
    )
  }

  const data = lyrics.data
  return (
    <div
      ref={box}
      tabIndex={0}
      role="region"
      aria-label="歌词"
      onWheel={touch}
      onTouchMove={touch}
      // the scrollbar (a click on a line is a seek, not a scroll)
      onPointerDown={(e) => e.target === e.currentTarget && touch()}
      onKeyDown={(e) => /^(Arrow|Page|Home|End| )/.test(e.key) && touch()}
      className={cn(shell, fade, 'py-[100px] outline-none lg:py-[124px]')}
    >
      {data.synced ? (
        <ol className="m-0 grid list-none gap-1 p-0">
          {data.lines.map((l, i) => {
            const on = i === active
            return (
              <li key={i} ref={(el) => void (lines.current[i] = el)} aria-current={on || undefined}>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onSeek(l.t)}
                  className={cn(
                    'ojou-lyric grid w-full cursor-pointer justify-items-center gap-0.5 border-0 bg-transparent px-[7%] py-1.5 text-center font-serif',
                    on && 'is-on',
                  )}
                >
                  <span className="text-[15px] leading-snug font-semibold text-pretty">{l.text || '♪'}</span>
                  {l.sub.map((s, k) => (
                    <span key={k} className="text-[12.5px] leading-snug text-pretty opacity-80">
                      {s}
                    </span>
                  ))}
                </button>
              </li>
            )
          })}
        </ol>
      ) : (
        <div className="grid gap-1 px-[7%] text-center font-serif text-[15px] leading-relaxed text-ink">
          {data.lines.map((l, i) => (l ? <p key={i} className="m-0 text-pretty">{l}</p> : <span key={i} aria-hidden="true" className="h-3" />))}
        </div>
      )}
    </div>
  )
})

/* ═══════════ pieces ═══════════ */

/** A record on a little turntable: spins while playing, the arm swings onto it. */
function Turntable({ playing, cover }: { playing: boolean; cover?: string }) {
  const [badCover, setBadCover] = useState<string | null>(null)
  const pic = cover && badCover !== cover ? cover : null
  return (
    <div aria-hidden="true" data-on={playing || undefined} className="ojou-deck relative mx-auto aspect-square w-[min(100%,232px)]">
      <div className="ojou-disc ojou-spin absolute inset-[5%] rounded-full border-[3px] border-ink">
        <div className="absolute inset-[30%] overflow-hidden rounded-full border-2 border-ink bg-accent-soft">
          {pic ? (
            <img src={pub(pic)} alt="" draggable={false} onError={() => setBadCover(pic)} className="block size-full object-cover select-none" />
          ) : (
            <span className="grid size-full place-items-center bg-[radial-gradient(circle_at_35%_30%,#fff,var(--color-accent-soft)_70%)]">
              <Bow className="w-[62%] translate-y-[8%]" />
            </span>
          )}
        </div>
        <span className="absolute top-1/2 left-1/2 size-[5%] -translate-1/2 rounded-full border-2 border-ink bg-paper" />
      </div>
      <span className="ojou-disc-shine pointer-events-none absolute inset-[5%] rounded-full" />
      <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <g className="ojou-arm">
          <path d="M221 20 L190 140 L178 163" fill="none" stroke="var(--color-ink)" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M221 20 L190 140 L178 163" fill="none" stroke="var(--color-pop)" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
          <rect x="168" y="156" width="17" height="25" rx="4" transform="rotate(28 176.5 168.5)" fill="var(--color-accent)" stroke="var(--color-ink)" strokeWidth={2.5} />
          <circle cx="221" cy="20" r="14" fill="var(--color-pop)" stroke="var(--color-ink)" strokeWidth={2.5} />
          <circle cx="221" cy="20" r="5.5" fill="var(--color-ink)" />
          <path d="M213 13a10 10 0 0 1 9-4" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" />
        </g>
      </svg>
    </div>
  )
}

/** Three bouncing bars while music plays. */
function Eq({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" data-on={on || undefined} className="ojou-eq inline-flex h-3 items-end gap-[2px] text-accent">
      <i />
      <i />
      <i />
    </span>
  )
}

function Skip({ dir }: { dir: 'prev' | 'next' }) {
  const line = { stroke: 'var(--color-ink)', strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  return (
    <svg viewBox="0 0 24 24" width={22} height={22} aria-hidden="true" className={cn(dir === 'prev' && '-scale-x-100')}>
      <path d="M5.5 5.5v13l10-6.5Z" fill="var(--color-accent-soft)" {...line} />
      <path d="M18.5 5.5v13" fill="none" {...line} strokeWidth={2.6} />
    </svg>
  )
}

function Repeat({ one }: { one: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 11V9.5a3 3 0 0 1 3-3h11M16 3.5l3 3-3 3" />
      <path d="M19.5 13v1.5a3 3 0 0 1-3 3h-11M8 20.5l-3-3 3-3" />
      {one && <path d="M11.2 10.6 12.6 9.6v5" strokeWidth={1.8} />}
    </svg>
  )
}

/** A small bar in the corner while the player is scrolled off screen. */
function MiniPlayer({
  song,
  line,
  playing,
  onToggle,
  onJump,
  onClose,
}: {
  song: Song
  line: string
  playing: boolean
  onToggle: () => void
  onJump: () => void
  onClose: () => void
}) {
  return (
    <div
      role="region"
      aria-label="迷你播放器"
      className="ojou-rise ui-pill ui-border ui-shadow fixed inset-x-3 bottom-3 z-[60] flex items-center gap-2 bg-paper py-1.5 pr-1.5 pl-1.5 sm:right-auto sm:bottom-4 sm:left-4 sm:w-[340px]"
    >
      <span aria-hidden="true" data-on={playing || undefined} className="ojou-deck relative size-10 shrink-0">
        <span className="ojou-disc ojou-spin absolute inset-0 rounded-full border-2 border-ink">
          <span className="absolute inset-[30%] rounded-full border border-ink bg-accent-soft" />
        </span>
      </span>
      <button type="button" onClick={onJump} className="grid min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left text-ink focus-visible:ui-focus">
        <span className="truncate text-[13px] leading-tight font-bold">
          {song.title}
          <span className="font-normal text-mute"> · {song.artist}</span>
        </span>
        <span className="truncate font-serif text-[12px] leading-tight text-accent">{line || '回到歌单 ↑'}</span>
      </button>
      <MiniButton label={playing ? '暂停' : '播放'} onClick={onToggle} accent>
        <Icon name={playing ? 'pause' : 'play'} size={18} tone="solid" />
      </MiniButton>
      <MiniButton label="停止并收起" onClick={onClose}>
        <Icon name="close" size={16} tone="line" />
      </MiniButton>
    </div>
  )
}

function MiniButton({ label, onClick, accent, children }: { label: string; onClick: () => void; accent?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        'ui-pill ui-border-thin grid size-9 shrink-0 cursor-pointer place-items-center focus-visible:ui-focus',
        accent ? 'ui-fill bg-accent text-white' : 'bg-paper text-ink hover:bg-canvas',
      )}
    >
      {children}
    </button>
  )
}

/* ═══════════ dev only: no songs yet ═══════════ */

function EmptyHint() {
  return (
    <section aria-labelledby="music-title" className="grid gap-5">
      <SectionTitle id="music-title" icon="music" kicker="playlist">
        魔王的歌单
      </SectionTitle>
      <div className="ui-r-lg grid gap-2 border-2 border-dashed border-accent/40 bg-paper/70 p-5 text-[14px] leading-relaxed text-mute">
        <p className="ui-head m-0 text-[15px] text-ink">还没有歌（这段提示只在开发时显示，正式网页里整块不出现）</p>
        <p className="m-0">
          1. 可以公开的歌：音乐和歌词放进 <code>public/music/free/</code>，例如 <code>song1.mp3</code>、<code>song1.lrc</code>
        </p>
        <p className="m-0">
          2. 在 <code>src/data.ts</code> 的 <code>songs</code> 里加一行：
          <code className="mt-1 block break-all">{"{ id: 'song1', title: '歌名', artist: '歌手', src: '/music/free/song1.mp3', lrc: '/music/free/song1.lrc' }"}</code>
        </p>
        <p className="m-0">
          只自己听、不上传的歌：放 <code>public/music/</code>，登记在 <code>src/songs.local.ts</code>（说明在 <code>src/data.ts</code>）。
        </p>
      </div>
    </section>
  )
}
