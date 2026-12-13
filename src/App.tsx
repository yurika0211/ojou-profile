import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { RibbonBanner, Sparkle, SparkleCluster } from '@/components/art/stickers'
import { AchievementHost } from '@/components/ui/achievement'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { ButtonLink } from '@/components/ui/button'
import { HoverCard } from '@/components/ui/hover-card'
import { Icon } from '@/components/ui/icon'
import { KineticText } from '@/components/ui/kinetic-text'
import { Marquee } from '@/components/ui/marquee'
import { TextRotate } from '@/components/ui/text-rotate'
import { cn, pub } from '@/lib/utils'
import { Bow, Heart, useSeen } from '@/components/ojou/bits'
import { MusicPlayer } from '@/components/ojou/player'
import { profile } from '@/data'
import { About, Audience, Contact, Fandom, Gallery, NG, Oshi, Status } from '@/sections'
import { TROPHIES, TROPHY_IDS, award, useTrophies } from '@/trophies'

function TrophyList() {
  const got = useTrophies()
  return (
    <div className="grid w-[260px] gap-2">
      <p className="ui-head m-0 text-[15px]">称号一览</p>
      <ul className="m-0 grid list-none gap-1.5 p-0">
        {TROPHY_IDS.map((id) => {
          const t = TROPHIES[id]
          const on = got.has(id)
          return (
            <li key={id} className={cn('flex items-center gap-2 text-[13px] leading-tight', !on && 'text-mute')}>
              <span className={cn('ui-pill ui-border-thin grid size-7 shrink-0 place-items-center', on ? 'ui-fill bg-accent text-white' : 'bg-canvas')}>
                <Icon name={on ? t.icon : 'lock'} size={15} tone="line" />
              </span>
              <span className="grid">
                <span className="ui-head">{on ? t.title : '？？？'}</span>
                <span className="text-[11px] text-mute">{on ? t.description : `提示：${t.hint}`}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function TopBar() {
  const got = useTrophies()
  return (
    <div className="sticky top-0 z-40 border-b-2 border-accent/20 bg-paper/85 backdrop-blur-md">
      <nav aria-label="页面" className="mx-auto flex max-w-[1040px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <a href="#top" className="flex items-baseline gap-2 text-ink no-underline">
          <span className="ojou-script text-[20px] leading-none">Mowwaa</span>
          <span className="ui-head text-[13px] leading-none text-accent">魔王城</span>
        </a>
        <HoverCard content={<TrophyList />} side="bottom" align="end">
          <button
            type="button"
            className="ui-head ui-border-thin ui-pill ui-shadow-sm flex cursor-pointer items-center gap-1.5 bg-paper py-1 pr-1.5 pl-3 text-[14px] text-ink focus-visible:ui-focus"
          >
            <Icon name="trophy" size={18} />
            称号
            <Badge variant="accent" count={got.size} />
            <span className="text-mute">/ {TROPHY_IDS.length}</span>
          </button>
        </HoverCard>
      </nav>
    </div>
  )
}

function Hero() {
  return (
    <header id="top" className="relative overflow-hidden bg-paper px-4 pt-10 pb-14 sm:px-6 md:pt-14 md:pb-16">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(80% 70% at 50% 0%, color-mix(in srgb, var(--color-accent-soft) 55%, transparent), transparent 70%)' }}
      />
      <Sparkle tone="paper" animated className="ojou-float absolute top-12 left-[7%] w-9" />
      <Sparkle tone="soft" animated className="absolute top-32 right-[8%] w-7" />
      <Sparkle tone="pop" animated className="absolute right-[18%] bottom-16 w-5" />
      <SparkleCluster className="absolute bottom-8 left-[4%] w-16 opacity-90 max-md:hidden" />

      <div className="relative mx-auto grid max-w-[1040px] items-center justify-items-center gap-7 md:grid-cols-[auto_auto] md:justify-center md:justify-items-start md:gap-14 lg:gap-20">
        <div className="grid justify-items-center">
          <div className="relative mt-9 md:mt-12">
            <Avatar src={pub(profile.avatar)} alt="Mowwaa 的头像" fallback="Mo" className="size-36 text-4xl md:size-52 md:text-5xl" />
            <Bow className="ojou-sway pointer-events-none absolute -top-11 left-1/2 w-24 -translate-x-1/2 md:-top-14 md:w-32" />
          </div>
          <RibbonBanner className="relative z-10 -mt-5 text-[15px] md:text-[17px]">魔王降临</RibbonBanner>
        </div>

        <div className="grid justify-items-center gap-3 text-center md:justify-items-start md:text-left">
          <p className="ojou-script m-0 text-[13px] tracking-[0.22em] text-accent uppercase">Welcome to the castle</p>
          <KineticText as="h1" text={profile.name} impact="参上!" wave className="ojou-script m-0 text-[clamp(56px,15vw,104px)] text-ink" />
          <p className="ui-head m-0 text-[clamp(17px,4.6vw,22px)]">
            {profile.pName} <span className="text-accent">·</span> {profile.tantou} <Heart />
          </p>
          <p className="m-0 text-[15px] text-mute">欢迎来到魔王城，勇者。随便逛，别客气。</p>
          <p className="m-0 flex flex-wrap items-baseline justify-center gap-x-1.5 text-[15px] text-mute md:justify-start">
            今日称号：
            <TextRotate words={profile.taglines} className="ui-head text-accent" />
          </p>
          <div className="flex flex-wrap justify-center gap-2 md:justify-start">
            <Badge variant="accent">{profile.born}</Badge>
            <Badge variant="paper">{profile.mbti}</Badge>
            <Badge variant="paper">ip {profile.ip}</Badge>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3 md:justify-start">
            <ButtonLink href="#audience" variant="accent" sfx="参上!" icon={<Icon name="crown" size={20} tone="line" />}>
              谒见魔王
            </ButtonLink>
            <ButtonLink href="#contact" variant="paper" sfx="お邪魔!">
              联络方式
            </ButtonLink>
          </div>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  const [ref, seen] = useSeen<HTMLElement>(0.9)
  useEffect(() => {
    if (seen) award('finale')
  }, [seen])
  return (
    // pb-24: room for the mini music player docked at the bottom
    <footer ref={ref} className="grid justify-items-center gap-2 px-4 pt-4 pb-24 text-center">
      <Bow className="ojou-sway w-16" />
      <p className="ojou-script m-0 text-[clamp(22px,6vw,30px)]">See you next time</p>
      <p className="m-0 text-[14px] text-mute">哼哼，居然看到了最后。魔王城随时欢迎你再来。</p>
      <p className="m-0 mt-3 text-[11px] text-mute/80">© Mowwaa</p>
      <div className="ojou-stitch mt-2 grid max-w-[560px] gap-1 pt-3 text-[12px] leading-relaxed text-pretty text-mute">
        <p className="m-0">本网站为非商业性质的个人介绍网站，相关角色仅用于表达个人兴趣与喜好。本网站与万代南梦宫娱乐及《偶像大师》系列官方不存在任何关联。</p>
        <p className="m-0">THE IDOLM@STER™ &amp; ©Bandai Namco Entertainment Inc.</p>
        <p className="m-0">如相关内容涉及权利争议，请联系本站管理者处理。</p>
      </div>
    </footer>
  )
}

/** Two sections side by side on wide screens, stacked on phones. */
function Pair({ children }: { children: ReactNode }) {
  return <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-8">{children}</div>
}

/**
 * The browser jumps to #hash before React has rendered anything, so a refresh or a shared
 * link like /#contact would stay at the top. Jump again once the page (and its fonts) are
 * laid out, and once more after late layout shifts, unless the visitor has already scrolled.
 */
function useHashOnLoad() {
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1))
    if (!id) return
    let moved = false
    const stop = () => (moved = true)
    const opts = { passive: true } as const
    window.addEventListener('wheel', stop, opts)
    window.addEventListener('touchmove', stop, opts)
    window.addEventListener('keydown', stop)
    const jump = () => {
      if (!moved) document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
    let raf = 0
    document.fonts.ready.then(() => (raf = requestAnimationFrame(jump)))
    const late = window.setTimeout(jump, 700)
    const done = window.setTimeout(stop, 1500)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(late)
      clearTimeout(done)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchmove', stop)
      window.removeEventListener('keydown', stop)
    }
  }, [])
}

export default function App() {
  useHashOnLoad()
  useEffect(() => {
    const t = window.setTimeout(() => award('welcome'), 1500)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="ojou-page min-h-svh">
      <AchievementHost position="bottom-right" heading="称号获得" sfx="GET!" max={3} />
      <TopBar />
      <Hero />
      <div aria-hidden="true" className="ojou-lace" />
      <Marquee words={['魔王降临', 'Mowwaa', '魔王P', '久川凪担当', 'IDOLM@STER', 'FIRE EMBLEM', 'BanG Dream!', '勇者请留步']} tone="paper" speed={36} className="mt-6" />
      <main className="mx-auto grid max-w-[1040px] gap-12 px-4 pt-12 pb-10 sm:gap-14 sm:px-6">
        <Pair>
          <About />
          <Status />
        </Pair>
        <Audience />
        <Fandom />
        <Oshi />
        <Gallery />
        <MusicPlayer />
        <NG />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
