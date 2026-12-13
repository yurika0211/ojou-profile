/* Dev-only tool: turn a song's lyrics into a scrolling .lrc by ear.
   Play the song and press Space the moment each line starts. Only shown under `npm run dev`;
   saving goes through the small endpoint in vite.config.ts, which exists on the dev server only. */

import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { cn } from '@/lib/utils'
import type { Lyrics } from '@/components/ojou/lrc'

/** `tied`: a translation that comes up together with the line above it. */
type Row = { text: string; t: number | null; skip?: boolean; tied?: boolean }
type Mark = 'now' | 'same' | 'skip'

/** mm:ss.xx, as in an .lrc time tag */
export function lrcTime(t: number) {
  const cs = Math.max(0, Math.round(t * 100))
  const m = Math.floor(cs / 6000)
  const s = Math.floor(cs / 100) % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`
}

function rowsOf(data: Lyrics): Row[] {
  if (!data.synced) return data.lines.filter((l) => l.trim()).map((text) => ({ text, t: null }))
  // timing again: translations stay attached to their line
  return data.lines.flatMap((l) => [{ text: l.text, t: null }, ...l.sub.map((text) => ({ text, t: null, tied: true }))])
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function LrcTimer({
  song,
  data,
  time,
  playing,
  now,
  seek,
  play,
  toggle,
  onClose,
  onSaved,
}: {
  song: { title: string; artist: string; lrc: string }
  data: Lyrics
  time: number
  playing: boolean
  now: () => number
  seek: (t: number) => void
  play: () => void
  toggle: () => void
  onClose: () => void
  onSaved: (note: string) => void
}) {
  const [st, setSt] = useState(() => ({ rows: rowsOf(data), at: 0 }))
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const box = useRef<HTMLOListElement>(null)
  const items = useRef<(HTMLLIElement | null)[]>([])
  const { rows, at } = st
  const left = rows.length - at
  const timed = rows.filter((r) => r.t != null).length
  // a .txt / .md source is saved next to it as .lrc
  const target = song.lrc.replace(/\.[^./]*$/, '') + '.lrc'

  const mark = (how: Mark) => {
    if (at >= rows.length) return
    let t: number | null = now()
    if (how === 'same') t = rows.slice(0, at).findLast((r) => r.t != null)?.t ?? t
    if (how === 'skip') t = null
    const next = rows.slice()
    let i = at
    do {
      next[i] = { ...next[i], t, skip: how === 'skip' }
      i++
    } while (i < next.length && next[i].tied)
    setSt({ rows: next, at: i })
  }

  const undo = () => {
    if (at === 0) return
    const next = rows.slice()
    let i = at - 1
    while (i > 0 && next[i].tied) {
      next[i] = { ...next[i], t: null, skip: false }
      i--
    }
    const back = next[i].t ?? next.slice(0, i).findLast((r) => r.t != null)?.t ?? null
    next[i] = { ...next[i], t: null, skip: false }
    setSt({ rows: next, at: i })
    // go back a little so the line can be caught again
    if (back != null) seek(back - 3)
  }

  const act = useRef({ mark, undo })
  act.current = { mark, undo }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      // a focused control keeps its own keys
      if ((e.target as Element | null)?.closest?.('button, input, textarea, select, a, [contenteditable]')) return
      const k = e.key.toLowerCase()
      if (k === ' ' || k === 'enter') act.current.mark('now')
      else if (k === 't') act.current.mark('same')
      else if (k === 's') act.current.mark('skip')
      else if (k === 'backspace') act.current.undo()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // keep the next line in the middle
  useEffect(() => {
    const el = box.current
    const li = items.current[Math.min(at, rows.length - 1)]
    if (el && li) el.scrollTo({ top: li.offsetTop + li.offsetHeight / 2 - el.clientHeight / 2, behavior: 'smooth' })
  }, [at, rows.length])

  const text = () =>
    [
      `[ti:${song.title}]`,
      `[ar:${song.artist}]`,
      ...rows.filter((r) => r.t != null && !r.skip).map((r) => `[${lrcTime(r.t!)}]${r.text}`),
    ].join('\n') + '\n'

  const save = async () => {
    if (left > 0 && !confirm(`还有 ${left} 行没打轴，保存后这些行不会显示。继续保存吗？`)) return
    setBusy(true)
    setNote(null)
    try {
      const res = await fetch('/__save-lrc', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-ojou-lrc': '1' },
        body: JSON.stringify({ path: target, text: text() }),
      })
      if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`)
      const info = (await res.json()) as { file: string; backup?: string }
      onSaved(
        `已保存到 ${info.file}` +
          (info.backup ? `，原来的文件备份成了 ${info.backup}` : '') +
          (target !== song.lrc ? `。记得把歌单里这首的 lrc 改成 '${target}'` : ''),
      )
    } catch (e) {
      download(target.slice(target.lastIndexOf('/') + 1), text())
      setNote(`没能直接保存（${e instanceof Error ? e.message : e}），已改成下载，下载好后放到 public${target}`)
    } finally {
      setBusy(false)
    }
  }

  const close = () => {
    if (at > 0 && !confirm('打好的轴还没保存，确定退出吗？')) return
    onClose()
  }

  // after a click, give the keys back to the page so Space marks the next line again
  const tap = (fn: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
    fn()
    e.currentTarget.blur()
  }
  const btn =
    'ui-pill ui-border-thin inline-flex cursor-pointer items-center gap-1.5 bg-paper px-3 py-1 text-[13px] text-ink hover:bg-canvas focus-visible:ui-focus disabled:cursor-not-allowed disabled:opacity-45'
  const kbd = 'rounded border border-ink/25 px-1 font-mono text-[11px] text-mute'

  return (
    <div className="grid gap-3 p-3 pt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[13px]">
        <p className="ui-head m-0 text-ink">
          打轴 <span className="text-mute">（只在本机 npm run dev 时出现）</span>
        </p>
        <p className="m-0 text-mute tabular-nums">
          {lrcTime(time)} · 已打 {at}/{rows.length} 行
        </p>
      </div>

      <ol ref={box} aria-label="打轴进度" className="relative m-0 h-[220px] list-none overflow-y-auto overscroll-contain p-0 lg:h-[252px]">
        {rows.map((r, i) => (
          <li
            key={i}
            ref={(el) => void (items.current[i] = el)}
            aria-current={i === at || undefined}
            className={cn(
              'grid grid-cols-[68px_minmax(0,1fr)] items-baseline gap-2 border-l-4 px-2 py-1 text-[14px]',
              i === at ? 'border-accent bg-accent-soft/50 font-semibold text-ink' : 'border-transparent',
              i < at && 'text-ink/60',
            )}
          >
            <span className="text-[12px] text-mute tabular-nums">{r.skip ? '跳过' : r.t != null ? lrcTime(r.t) : ''}</span>
            <span className={cn('min-w-0 text-pretty', r.skip && 'line-through', r.tied && 'pl-3 text-[13px]')}>
              {r.tied && <span className="mr-1 text-mute">↳</span>}
              {r.text || <span className="text-mute">（间奏）</span>}
            </span>
          </li>
        ))}
        {left === 0 && <li className="px-2 py-3 text-center text-[13px] text-accent">全部打完了，点「保存」</li>}
      </ol>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={tap(() => (seek(0), play()))}>
          从头开始
        </button>
        <button type="button" className={btn} onClick={tap(toggle)}>
          {playing ? '暂停' : '播放'}
        </button>
        <button type="button" disabled={!left} className={cn(btn, 'ui-fill bg-accent text-white hover:bg-accent')} onClick={tap(() => mark('now'))}>
          这一行开始 <kbd className={cn(kbd, 'border-white/50 text-white/85')}>空格</kbd>
        </button>
        <button type="button" disabled={!left || at === 0} className={btn} onClick={tap(() => mark('same'))}>
          上一行的翻译 <kbd className={kbd}>T</kbd>
        </button>
        <button type="button" disabled={!left} className={btn} onClick={tap(() => mark('skip'))}>
          跳过 <kbd className={kbd}>S</kbd>
        </button>
        <button type="button" disabled={at === 0} className={btn} onClick={tap(undo)}>
          撤销 <kbd className={kbd}>⌫</kbd>
        </button>
        <span className="grow" />
        <button type="button" disabled={!timed || busy} className={cn(btn, 'ui-head')} onClick={tap(save)}>
          {busy ? '保存中…' : '保存'}
        </button>
        <button type="button" className={btn} onClick={tap(close)}>
          退出
        </button>
      </div>

      <p className="m-0 text-[12px] leading-relaxed text-mute">
        播放后，每句开口的那一刻按空格。原文下面紧跟的中文翻译按 T，会和上一句一起出现；作词、作曲这种不想显示的行按 S
        跳过；按错了按退格，会退回 3 秒重来。
      </p>
      {note && (
        <p role="status" className="m-0 text-[12px] text-accent">
          {note}
        </p>
      )}
    </div>
  )
}
