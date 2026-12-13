import { useId } from 'react'
import type { ReactNode } from 'react'
import { Sparkle } from '@/components/art/stickers'
import { cn } from '@/lib/utils'

/* The throne room behind 谒见魔王: a wine-dark hall with velvet drapes, a rose window,
   candelabra and the demon king's throne. Colours come from the theme tokens plus the
   --throne-* shades defined on .throne-stage (ojou.css), so this must sit inside it. */

const useUid = () => 't' + useId().replace(/[^\w-]/g, '')
const LINE = { stroke: 'var(--color-ink)', strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const stop = (offset: string, color: string, opacity?: number) => (
  <stop offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />
)

/* ───────────── the throne ───────────── */

const FRAME = 'M44 300V112C44 70 86 44 130 34C174 44 216 70 216 112V300Z'
const PANEL = 'M60 300V118C60 86 94 64 130 56C166 64 200 86 200 118V300Z'
const HEART = 'M12 20.5S2 14.2 2 7.6C2 4.5 4.4 2 7.3 2c2 0 3.7 1.1 4.7 2.8C13 3.1 14.7 2 16.7 2 19.6 2 22 4.5 22 7.6c0 6.6-10 12.9-10 12.9Z'

export function Throne({ className }: { className?: string }) {
  const id = useUid()
  const gold = `url(#${id}g)`
  return (
    <svg viewBox="0 0 260 300" aria-hidden="true" className={cn('block h-auto w-full overflow-visible', className)}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="0" y1="0" y2="1">
          {stop('0', 'var(--throne-gold-hi)')}
          {stop('.55', 'var(--color-pop)')}
          {stop('1', 'var(--throne-gold-lo)')}
        </linearGradient>
        <radialGradient id={`${id}v`} cx=".5" cy=".28" r=".75">
          {stop('0', 'var(--throne-velvet-hi)')}
          {stop('.45', 'var(--color-accent)')}
          {stop('1', 'var(--throne-velvet-lo)')}
        </radialGradient>
        {/* button-tufted velvet: a diamond lattice with a gold stud at every crossing */}
        <pattern id={`${id}t`} width="24" height="24" patternUnits="userSpaceOnUse" x="10" y="10">
          <path d="M0 12L12 0L24 12L12 24Z" fill="none" style={{ stroke: 'var(--throne-velvet-lo)' }} strokeWidth="1.6" opacity=".75" />
          <circle cx="12" cy="0" r="1.9" style={{ fill: 'var(--throne-gold-hi)' }} />
          <circle cx="0" cy="12" r="1.9" style={{ fill: 'var(--throne-gold-hi)' }} />
          <circle cx="24" cy="12" r="1.9" style={{ fill: 'var(--throne-gold-hi)' }} />
          <circle cx="12" cy="24" r="1.9" style={{ fill: 'var(--throne-gold-hi)' }} />
        </pattern>
      </defs>

      {/* posts + orb finials */}
      {[18, 214].map((x) => (
        <g key={x}>
          <rect x={x} y="84" width="28" height="216" rx="6" fill={gold} {...LINE} />
          <path d={`M${x + 7} 96V290`} stroke="var(--throne-gold-hi)" strokeWidth="3" strokeLinecap="round" opacity=".7" />
          <path d={`M${x + 14} 56V44`} {...LINE} />
          <circle cx={x + 14} cy="40" r="4.5" fill={gold} {...LINE} strokeWidth={2.5} />
          <circle cx={x + 14} cy="70" r="14" fill={gold} {...LINE} />
          <path d={`M${x + 8} 64q3-4 8-4`} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".7" />
        </g>
      ))}

      {/* gilt frame, velvet back, tufting */}
      <path d={FRAME} fill={gold} {...LINE} />
      <path d={PANEL} fill={`url(#${id}v)`} {...LINE} strokeWidth={2.5} />
      <path d={PANEL} fill={`url(#${id}t)`} />
      <path d="M68 116C70 92 98 72 130 64" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".28" />

      {/* heart crest */}
      <g transform="translate(114.4 66) scale(1.3)">
        <path d={HEART} fill={gold} {...LINE} strokeWidth={2.2} />
        <path d="M6 6.5c.6-1.2 1.6-1.8 2.8-1.8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".8" />
      </g>

      {/* crown on the peak */}
      <path d="M106 40L100 14L117 27L130 4L143 27L160 14L154 40Z" fill={gold} {...LINE} />
      <rect x="103" y="34" width="54" height="9" rx="3" fill={gold} {...LINE} strokeWidth={2.5} />
      <circle cx="130" cy="24" r="4" fill="var(--color-accent)" {...LINE} strokeWidth={2} />
      {[100, 130, 160].map((x, k) => (
        <circle key={x} cx={x} cy={k === 1 ? 4 : 14} r="3.6" fill={gold} {...LINE} strokeWidth={2} />
      ))}

      {/* arms + seat (mostly behind the text box, but they ground the silhouette) */}
      {[4, 194].map((x) => (
        <g key={x}>
          <rect x={x} y="232" width="62" height="26" rx="13" fill={`url(#${id}v)`} {...LINE} />
          <circle cx={x === 4 ? 17 : 243} cy="245" r="9" fill={gold} {...LINE} strokeWidth={2.5} />
        </g>
      ))}
      <rect x="40" y="262" width="180" height="40" rx="8" fill="var(--throne-velvet-lo)" {...LINE} />
      <path d="M48 270H212" stroke="var(--color-pop)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/* ───────────── rose window ───────────── */

export function RoseWindow({ className }: { className?: string }) {
  const id = useUid()
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className={cn('block h-auto', className)}>
      <defs>
        <radialGradient id={`${id}l`}>
          {stop('0', 'var(--color-accent-soft)', 0.55)}
          {stop('.6', 'var(--color-accent)', 0.22)}
          {stop('1', 'var(--color-accent)', 0)}
        </radialGradient>
      </defs>
      <circle r="100" fill={`url(#${id}l)`} />
      <g fill="none" stroke="var(--color-pop)" strokeLinejoin="round" opacity=".55">
        <circle r="88" strokeWidth="3" />
        <circle r="80" strokeWidth="1.2" />
        {Array.from({ length: 12 }, (_, k) => (
          <g key={k} transform={`rotate(${k * 30})`}>
            <path d="M0 -20C13 -38 13 -62 0 -78C-13 -62 -13 -38 0 -20Z" strokeWidth="1.6" style={{ fill: 'var(--color-accent-soft)', fillOpacity: 0.16 }} />
            <circle cy="-70" r="5" strokeWidth="1.2" transform="rotate(15)" />
          </g>
        ))}
        <circle r="18" strokeWidth="2" style={{ fill: 'var(--color-accent)', fillOpacity: 0.35 }} />
      </g>
    </svg>
  )
}

/* ───────────── candelabra ───────────── */

const CANDLES = [
  { x: 10, top: 24, cup: 44 },
  { x: 32, top: 12, cup: 36 },
  { x: 54, top: 24, cup: 44 },
]

export function Candelabra({ className }: { className?: string }) {
  const id = useUid()
  const gold = 'var(--color-pop)'
  return (
    <svg viewBox="0 -14 64 146" aria-hidden="true" className={cn('block h-auto overflow-visible', className)}>
      <defs>
        <radialGradient id={`${id}h`}>
          {stop('0', 'var(--throne-gold-hi)', 0.75)}
          {stop('.4', 'var(--color-accent-soft)', 0.25)}
          {stop('1', 'var(--color-accent-soft)', 0)}
        </radialGradient>
      </defs>
      {CANDLES.map((c) => (
        <circle key={`h${c.x}`} cx={c.x} cy={c.top - 9} r="17" fill={`url(#${id}h)`} className="throne-glow" />
      ))}
      <path d="M10 46Q10 64 32 64Q54 64 54 46" fill="none" stroke="var(--color-ink)" strokeWidth="7.5" strokeLinecap="round" />
      <path d="M10 46Q10 64 32 64Q54 64 54 46" fill="none" stroke={gold} strokeWidth="3.5" strokeLinecap="round" />
      <rect x="28.5" y="38" width="7" height="84" rx="2" fill={gold} {...LINE} strokeWidth={2.5} />
      <circle cx="32" cy="88" r="6" fill={gold} {...LINE} strokeWidth={2.5} />
      <path d="M14 128Q32 108 50 128Z" fill={gold} {...LINE} strokeWidth={2.5} />
      {CANDLES.map((c) => (
        <g key={c.x}>
          <rect x={c.x - 4} y={c.top} width="8" height={c.cup - c.top} rx="1.5" fill="var(--color-paper)" {...LINE} strokeWidth={2} />
          <rect x={c.x - 7} y={c.cup} width="14" height="6" rx="2" fill={gold} {...LINE} strokeWidth={2} />
          <path
            className="throne-flame"
            d={`M${c.x} ${c.top - 17}C${c.x + 6} ${c.top - 9} ${c.x + 5} ${c.top - 3} ${c.x} ${c.top - 2}C${c.x - 5} ${c.top - 3} ${c.x - 6} ${c.top - 9} ${c.x} ${c.top - 17}Z`}
            style={{ fill: 'var(--throne-gold-hi)', stroke: 'var(--color-pop)', strokeWidth: 1.5 }}
          />
          <path d={`M${c.x} ${c.top - 9}c2 2.5 1.6 5-0 5.5c-1.6-.5-2-3 0-5.5Z`} fill="#fff" opacity=".9" className="throne-flame" />
        </g>
      ))}
    </svg>
  )
}

/* ───────────── drapes ───────────── */

const CURTAIN = 'M0 0H100C96 90 76 170 40 228C62 280 80 340 88 400H0Z'
const CURTAIN_EDGE = 'M100 0C96 90 76 170 40 228C62 280 80 340 88 400'
const FOLDS = ['M22 0C22 100 16 170 10 228C14 280 18 340 20 400', 'M48 0C46 100 36 170 22 228C32 280 40 340 46 400', 'M76 0C72 100 56 170 32 228C48 280 60 340 68 400']

function Tassel({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 46" aria-hidden="true" className={cn('block h-auto overflow-visible', className)}>
      <path d="M-4 6Q12 15 28 6" fill="none" stroke="var(--color-ink)" strokeWidth="6" strokeLinecap="round" />
      <path d="M-4 6Q12 15 28 6" fill="none" stroke="var(--color-pop)" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 17L5 39Q12 44 19 39L16 17Z" fill="var(--color-pop)" {...LINE} strokeWidth={2} />
      <path d="M9 24L8 38M12 24V40M15 24L16 38" stroke="var(--throne-gold-lo)" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="12" cy="13" r="5.5" fill="var(--color-pop)" {...LINE} strokeWidth={2} />
      <path d="M10 11.5q1.5-1.5 3.5-1.2" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity=".8" />
    </svg>
  )
}

function Curtain({ side }: { side: 'left' | 'right' }) {
  const id = useUid()
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-y-0 z-[15] w-[clamp(30px,11%,118px)]', side === 'left' ? 'left-0' : 'right-0 -scale-x-100')}
    >
      <svg viewBox="0 0 100 400" preserveAspectRatio="none" className="block size-full overflow-visible">
        <defs>
          <linearGradient id={`${id}s`} x1="0" x2="1" y1="0" y2="0">
            {stop('0', 'var(--throne-velvet-lo)')}
            {stop('.7', 'var(--color-accent)')}
            {stop('1', 'var(--throne-velvet-hi)')}
          </linearGradient>
          <linearGradient id={`${id}d`} x1="0" x2="0" y1="0" y2="1">
            {stop('0', '#000', 0)}
            {stop('.55', '#000', 0.05)}
            {stop('1', '#000', 0.4)}
          </linearGradient>
        </defs>
        <path d={CURTAIN} fill={`url(#${id}s)`} />
        {FOLDS.map((d) => (
          <g key={d}>
            <path d={d} fill="none" stroke="var(--throne-velvet-lo)" strokeWidth="7" vectorEffect="non-scaling-stroke" opacity=".7" />
            <path d={d} fill="none" stroke="var(--throne-velvet-hi)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" opacity=".55" transform="translate(5 0)" />
          </g>
        ))}
        <path d={CURTAIN} fill={`url(#${id}d)`} />
        <path d={CURTAIN_EDGE} fill="none" stroke="var(--color-ink)" strokeWidth="7" vectorEffect="non-scaling-stroke" />
        <path d={CURTAIN_EDGE} fill="none" stroke="var(--color-pop)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
      <Tassel className="absolute top-[54%] left-[40%] w-[clamp(14px,26%,26px)] -translate-x-1/2" />
    </div>
  )
}

/* ───────────── the hall ───────────── */

/** Everything behind the cast: wall glow, floor, drapes, valance, motes of gold. */
export function ThroneBackdrop() {
  return (
    // clipped to the card's inner radius here, not on the card, so the dialogue log can float above it
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[calc(var(--ui-r-lg)-var(--ui-bw))]">
      <span className="throne-floor-wrap absolute inset-x-0 bottom-0 h-[46%] overflow-hidden">
        <span className="throne-floor" />
      </span>
      <span className="throne-spot absolute top-0 left-[22%] h-[78%] w-[56%]" />
      <Sparkle tone="pop" animated className="ojou-float absolute top-[22%] left-[16%] z-[5] w-4 max-sm:hidden" />
      <Sparkle tone="soft" animated className="ojou-float absolute top-[34%] right-[17%] z-[5] w-3 [animation-delay:-1.6s] sm:w-5" />
      <Sparkle tone="pop" animated className="ojou-float absolute top-[15%] right-[26%] z-[5] w-3 [animation-delay:-3s]" />
      <Sparkle tone="paper" animated className="ojou-float absolute top-[48%] left-[26%] z-[5] w-2.5 opacity-70 [animation-delay:-2.2s] max-sm:hidden" />
      <Curtain side="left" />
      <Curtain side="right" />
      <span className="throne-valance absolute inset-x-0 top-0 z-[16]" />
      <span className="throne-gilt absolute inset-[7px] z-[17]" />
    </div>
  )
}

/** The throne with its rose window; `children` (the king) sits on it once `present`. */
export function ThroneSeat({ present, children, className }: { present: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn('relative w-[clamp(206px,32vw,292px)] shrink-0', className)}>
      <RoseWindow className="absolute top-[-16%] left-[-28%] w-[156%] max-w-none" />
      <Throne className="relative" />
      <div className={cn('absolute bottom-[4%] left-[13%] w-[74%]', present ? 'throne-arrive' : 'opacity-0')}>{children}</div>
    </div>
  )
}

/* ───────────── the pact seal ───────────── */

const SEAL = (() => {
  const n = 16
  const at = (r: number, a: number) => `${(40 + r * Math.cos(a)).toFixed(2)} ${(40 + r * Math.sin(a)).toFixed(2)}`
  let d = `M${at(34, 0)}`
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2
    const b = ((k + 1) / n) * Math.PI * 2
    d += `Q${at(40, (a + b) / 2)} ${at(34, b)}`
  }
  return d + 'Z'
})()

/** A wax seal reading 契, stamped onto the hall when the reader agrees to the pact. */
export function PactSeal({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('throne-stamp pointer-events-none block', className)}>
      <svg viewBox="0 0 80 80" className="block h-auto w-full overflow-visible">
        <path d={SEAL} fill="var(--color-accent)" {...LINE} />
        <circle cx="40" cy="40" r="27" fill="none" stroke="var(--throne-velvet-lo)" strokeWidth="3" />
        <circle cx="40" cy="40" r="23" fill="none" stroke="var(--throne-gold-hi)" strokeWidth="1.6" strokeDasharray="1.5 3.2" strokeLinecap="round" />
        <path d="M20 22q6-6 14-7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".45" />
        <text
          x="40"
          y="41"
          textAnchor="middle"
          dominantBaseline="central"
          style={{ fontFamily: 'var(--font-serif)', fontWeight: 900, fontSize: 30, fill: 'var(--throne-gold-hi)', stroke: 'var(--color-ink)', strokeWidth: 3, paintOrder: 'stroke' }}
        >
          契
        </text>
      </svg>
    </span>
  )
}
