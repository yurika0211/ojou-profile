import { useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Icon } from '@/components/ui/icon'
import type { IconName } from '@/components/ui/icon'
import { cn, pub } from '@/lib/utils'

/** A red satin bow (decorative). */
export function Bow({ className, tone = 'accent' }: { className?: string; tone?: 'accent' | 'soft' }) {
  const fill = tone === 'accent' ? 'var(--color-accent)' : 'var(--color-accent-soft)'
  const shade = tone === 'accent' ? 'color-mix(in srgb, var(--color-accent) 70%, #3a0d18)' : 'color-mix(in srgb, var(--color-accent-soft) 70%, var(--color-accent))'
  const line = { stroke: 'var(--color-ink)', strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  return (
    <svg viewBox="0 0 120 92" aria-hidden="true" className={cn('block h-auto overflow-visible', className)}>
      {/* tails */}
      <path d="M55 44 L36 86 L47 81 L52 90 L63 46 Z" fill={shade} {...line} />
      <path d="M65 44 L84 86 L73 81 L68 90 L57 46 Z" fill={shade} {...line} />
      {/* loops */}
      <path d="M60 38 C44 10 10 4 9 28 C8 52 40 52 60 44 Z" fill={fill} {...line} />
      <path d="M60 38 C76 10 110 4 111 28 C112 52 80 52 60 44 Z" fill={fill} {...line} />
      {/* folds + shine */}
      <path d="M52 40 C40 32 26 28 18 30" fill="none" stroke={shade} strokeWidth={3} strokeLinecap="round" />
      <path d="M68 40 C80 32 94 28 102 30" fill="none" stroke={shade} strokeWidth={3} strokeLinecap="round" />
      <path d="M20 22 C26 16 34 15 40 17" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" />
      <path d="M86 17 C92 15 98 17 101 21" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" />
      {/* knot */}
      <rect x="51" y="31" width="18" height="18" rx="6" fill={fill} {...line} />
      <path d="M55 36 h7" stroke="#fff" strokeOpacity={0.7} strokeWidth={2.5} strokeLinecap="round" />
    </svg>
  )
}

/** A tiny heart glyph. */
export function Heart({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 22" aria-hidden="true" className={cn('inline-block h-[0.9em] w-auto align-[-0.08em]', className)}>
      <path
        d="M12 20.5S2 14.2 2 7.6C2 4.5 4.4 2 7.3 2c2 0 3.7 1.1 4.7 2.8C13 3.1 14.7 2 16.7 2 19.6 2 22 4.5 22 7.6c0 6.6-10 12.9-10 12.9Z"
        fill="var(--color-accent)"
        stroke="var(--color-ink)"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <path d="M6 6.5c.6-1.2 1.6-1.8 2.8-1.8" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.8} />
    </svg>
  )
}

/** Section heading: an icon seal, a small kicker over the title, and a rule running off to the right. */
export function SectionTitle({ icon, kicker, children, id }: { icon: IconName; kicker?: string; children: ReactNode; id?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="ui-pill ui-border-thin ui-fill ui-shadow-sm grid size-10 shrink-0 place-items-center bg-accent text-white">
        <Icon name={icon} size={20} tone="line" />
      </span>
      <div className="grid">
        {kicker && <span className="ojou-script text-[12px] leading-tight tracking-[0.2em] text-accent uppercase">{kicker}</span>}
        <h2 id={id} className="ui-head m-0 text-[clamp(21px,4.8vw,26px)] leading-tight">
          {children}
        </h2>
      </div>
      <span aria-hidden="true" className="mt-4 ml-1 h-0.5 flex-1 rounded-full bg-[linear-gradient(90deg,var(--color-line),transparent)]" />
    </div>
  )
}

/** True once the element has been on screen (threshold share visible). */
export function useSeen<T extends HTMLElement>(threshold = 0.35): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen, threshold])
  return [ref, seen]
}

/** Gacha-card art for an oshi: a medallion with a bow, gold for SSR. Shows `img` inside the
    ring when there is one (and it loads); otherwise the monogram `glyph`. */
export function OshiArt({ glyph, heart, ssr, img }: { glyph: string; heart: boolean; ssr: boolean; img?: string }) {
  const ring = ssr ? 'var(--color-pop)' : 'var(--color-accent)'
  const [broken, setBroken] = useState<string | null>(null)
  const pic = img && broken !== img ? img : null
  return (
    <span className="@container relative mx-auto grid aspect-square w-[78%] place-items-center">
      <span
        className="ui-pill absolute inset-0 border-[3px] border-ink"
        style={{
          background: `radial-gradient(circle at 35% 30%, #fff, color-mix(in srgb, ${ring} 22%, var(--color-paper)) 62%, color-mix(in srgb, ${ring} 45%, var(--color-paper)))`,
          boxShadow: `inset 0 0 0 5px var(--color-paper), inset 0 0 0 7px ${ring}`,
        }}
      />
      {pic ? (
        <img
          src={pub(pic)}
          alt=""
          draggable={false}
          decoding="async"
          onError={() => setBroken(pic)}
          className="absolute inset-[10px] block size-[calc(100%-20px)] rounded-full object-cover object-[50%_18%] select-none"
        />
      ) : (
        <span
          className="relative text-ink"
          style={{
            fontFamily: 'var(--font-serif)',
            fontWeight: 900,
            fontSize: glyph.length > 1 ? 'clamp(26px, 34cqw, 46px)' : 'clamp(40px, 52cqw, 72px)',
            lineHeight: 1,
            textShadow: `2px 2px 0 ${ring}`,
          }}
        >
          {glyph}
        </span>
      )}
      <Bow className="absolute -top-[16%] left-1/2 w-[46%] -translate-x-1/2" />
      {heart && <Heart className="absolute right-[2%] bottom-[4%] h-[20%]" />}
    </span>
  )
}
