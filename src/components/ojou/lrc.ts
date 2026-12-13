/* Lyrics for the music player.

   Synced (.lrc):   [01:02.50]a line        one or more time tags per line
                    [01:02.50]its translation   same time again = shown under the line above
                    [offset:+300]           shifts every line (ms; positive = earlier)
   Plain text (no time tags at all): shown as a still list. Simple Markdown marks
   (#, >, -, **) are stripped so a .md file of lyrics works too. */

export type LyricLine = { t: number; text: string; sub: string[] }
export type Lyrics = { synced: true; lines: LyricLine[] } | { synced: false; lines: string[] }

const TIME = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g
const WORD_TIME = /<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g
const TAG = /^\[([a-z]+):(.*)\]\s*$/i

export function parseLyrics(raw: string): Lyrics {
  const rows = raw.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)
  let offset = 0
  const timed: { t: number; text: string; order: number }[] = []

  rows.forEach((row, order) => {
    const tag = row.trim().match(TAG)
    if (tag) {
      if (tag[1].toLowerCase() === 'offset') offset = Number(tag[2]) / 1000 || 0
      return
    }
    const times: number[] = []
    let rest = row
    for (const m of row.matchAll(TIME)) {
      const frac = m[3] ? Number(m[3]) / 10 ** m[3].length : 0
      times.push(Number(m[1]) * 60 + Number(m[2]) + frac)
      rest = rest.replace(m[0], '')
    }
    if (!times.length) return
    const text = rest.replace(WORD_TIME, '').trim()
    for (const t of times) timed.push({ t, text, order })
  })

  if (timed.length) {
    timed.sort((a, b) => a.t - b.t || a.order - b.order)
    const lines: LyricLine[] = []
    for (const { t, text } of timed) {
      const at = Math.max(0, t - offset)
      const last = lines[lines.length - 1]
      // a second line at the same moment is a translation of the first
      if (last && Math.abs(last.t - at) < 0.01) {
        if (text) {
          if (last.text) last.sub.push(text)
          else last.text = text
        }
      } else lines.push({ t: at, text, sub: [] })
    }
    return { synced: true, lines }
  }

  const lines: string[] = []
  let fenced = false
  for (const row of rows) {
    if (/^\s*```/.test(row)) {
      fenced = !fenced
      continue
    }
    const text = row
      .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/, '')
      .replace(/(\*\*|__)(.+?)\1/g, '$2')
      .trim()
    if (/^([-*_]\s*){3,}$/.test(text)) continue // a Markdown rule
    if (TAG.test(text)) continue // [ti:…] [ar:…] and the like
    if (!fenced) lines.push(text)
  }
  while (lines.length && !lines[0]) lines.shift()
  while (lines.length && !lines[lines.length - 1]) lines.pop()
  return { synced: false, lines }
}

/** Index of the line being sung at `time` (-1 before the first line). */
export function lineAt(lines: LyricLine[], time: number) {
  let lo = 0
  let hi = lines.length - 1
  let hit = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (lines[mid].t <= time) {
      hit = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return hit
}

/** Lyrics files from Chinese sites are often GBK; read UTF-8 first and fall back. */
export async function loadLyrics(url: string, signal?: AbortSignal): Promise<Lyrics | null> {
  const res = await fetch(url, { signal })
  // some hosts answer a missing file with the page itself
  if (!res.ok || (res.headers.get('content-type') || '').includes('text/html')) return null
  const buf = await res.arrayBuffer()
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buf)
  } catch {
    text = new TextDecoder('gbk').decode(buf)
  }
  return parseLyrics(text)
}
