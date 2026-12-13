import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Mascot } from '@/components/art/mascot'
import type { MascotColors } from '@/components/art/mascot'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button, ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { DialogueBox } from '@/components/ui/dialogue-box'
import type { DialogueLine } from '@/components/ui/dialogue-box'
import { GachaCard } from '@/components/ui/gacha-card'
import { Icon } from '@/components/ui/icon'
import { ImageLoader } from '@/components/ui/image-loader'
import { Reveal } from '@/components/ui/reveal'
import { StatBar } from '@/components/ui/stat-bar'
import { unlockAchievement } from '@/components/ui/use-achievement'
import { cn, pub } from '@/lib/utils'
import { Bow, Heart, OshiArt, SectionTitle, useSeen } from '@/components/ojou/bits'
import { Candelabra, PactSeal, ThroneBackdrop, ThroneSeat } from '@/components/ojou/throne'
import { prefersReducedMotion } from '@/fx'
import { contacts, fandoms, gallery, imasOrder, ng, oshi, sheet, stats } from '@/data'
import { award, trophyIcon } from '@/trophies'

/** Koma from the kit, in the 魔王P card's colours: pink hair, red eyes, crimson ribbon. */
export const MAOU_DRESS: MascotColors = {
  hair: '#f4cbd7',
  eyes: '#c8243f',
  outfit: '#fff4f7',
  trim: '#a3223f',
  ribbon: '#d92c4b',
}

function useMedia(query: string) {
  const [match, setMatch] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query)
    const on = () => setMatch(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [query])
  return match
}

/* ───────────── 档案 ───────────── */

export function About() {
  return (
    <section aria-labelledby="about" className="grid content-start gap-5">
      <SectionTitle id="about" icon="scroll" kicker="profile">
        魔王档案
      </SectionTitle>
      <Reveal from="up">
        <Card bodyClassName="gap-0 px-5 pt-3 pb-4 sm:px-7">
          <dl className="m-0 grid">
            {sheet.map((row) => (
              <div key={row.k} className="flex items-baseline gap-4 py-2.5 not-first:border-t-2 not-first:border-dashed not-first:border-accent/25">
                <dt className="ui-head w-10 shrink-0 text-[15px] text-accent">{row.k}</dt>
                <dd className="m-0 text-[16px]">
                  {row.v}
                  {row.note && <span className="ml-1 text-[13px] text-mute">{row.note}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </Reveal>
    </section>
  )
}

/* ───────────── 能力值 ───────────── */

export function Status() {
  return (
    <section aria-labelledby="status" className="grid content-start gap-5">
      <SectionTitle id="status" icon="bolt" kicker="status">
        魔王能力值
      </SectionTitle>
      <Reveal from="up">
        <Card bodyClassName="gap-3 px-5 pt-5 pb-5 sm:gap-4 sm:px-7">
          {stats.map((s) => (
            <StatBar
              key={s.label}
              label={s.label}
              value={s.value}
              rank={s.rank}
              className="max-sm:grid-cols-[1fr_46px] max-sm:gap-x-3 max-sm:gap-y-2 max-sm:[&>span:first-child]:col-span-2 [&>span:first-child]:text-[16px]"
            />
          ))}
          <p className="m-0 text-right text-[12px] text-mute">※ 魔王自评，仅供参考</p>
        </Card>
      </Reveal>
    </section>
  )
}

/* ───────────── 谒见: the dialogue ───────────── */

const SCRIPT: DialogueLine[] = [
  { text: '哦？有勇者闯进魔王城了。欢迎，本魔王就是 *Mowwaa*。', expression: 'smug' },
  { text: '在偶像大师界人称 *魔王P*，是 *久川凪* 的担当。', expression: 'happy' },
  { text: '*06* 年生，*INTP*，领地在长春和大连。平时玩娃，打单机和主机游戏。', expression: 'neutral' },
  { text: '偶像大师的爱之序列：*灰灰 > 学马 > 本家 > 闪彩 = 百万*。邦多利也在魔王的版图之内。', expression: 'wink' },
  { text: '还有火焰纹章系列……那是连魔王都 *无法自拔* 的东西。', expression: 'surprised' },
  { text: '画画嘛，本魔王自认苦手……不过画廊里都是亲笔，看的时候手下留情。', expression: 'hurt' },
  {
    text: '那么，勇者——要不要和魔王缔结契约，做个朋友？',
    expression: 'smug',
    choices: [
      { label: '缔结契约！', value: 'yes' },
      { label: '（单膝跪下）遵命，魔王大人', value: 'kneel' },
    ],
  },
  { text: '*哼哼哈哈哈！* 契约成立。从今天起，你就是魔王的同伴了。', expression: 'happy' },
]

export function Audience() {
  const [ref, seen] = useSeen<HTMLDivElement>(0.4)
  const [run, setRun] = useState(0)
  const [done, setDone] = useState(false)
  const [line, setLine] = useState(0)
  const [talking, setTalking] = useState(false)
  const [pact, setPact] = useState(false)
  const hop = useRef<HTMLDivElement>(null)

  // the king hops on every new line, like the box's own portrait would
  useEffect(() => {
    if (line === 0 || prefersReducedMotion()) return
    hop.current?.animate(
      [
        { translate: '0 0', scale: '1 1' },
        { translate: '0 -14px', scale: '.97 1.04', offset: 0.4 },
        { translate: '0 0', scale: '1.02 .98', offset: 0.75 },
        { translate: '0 0', scale: '1 1' },
      ],
      { duration: 460, easing: 'cubic-bezier(.2,1.4,.4,1)' },
    )
  }, [line])

  const replay = () => {
    setRun((r) => r + 1)
    setDone(false)
    setLine(0)
    setPact(false)
  }

  return (
    <section id="audience" aria-labelledby="audience-title" className="grid scroll-mt-24 gap-5">
      <SectionTitle id="audience-title" icon="crown" kicker="audience">
        谒见魔王
      </SectionTitle>
      <div ref={ref} className="throne-stage ui-card relative isolate">
        <ThroneBackdrop />

        <div className="relative z-10 flex items-end justify-center gap-[clamp(10px,6vw,72px)] overflow-x-clip pt-9 sm:pt-11">
          <Candelabra className="mb-3 w-[clamp(40px,5.5vw,58px)] max-sm:hidden" />
          <ThroneSeat present={seen}>
            <div ref={hop} className="origin-bottom">
              <div className={cn(talking && 'throne-talk')}>
                <Mascot {...MAOU_DRESS} expression={SCRIPT[line]?.expression ?? 'smug'} talking={talking} />
              </div>
            </div>
          </ThroneSeat>
          <Candelabra className="mb-3 w-[clamp(40px,5.5vw,58px)] max-sm:hidden" />
        </div>

        <div className="relative z-20 -mt-10 grid min-h-[188px] justify-items-center px-3 pb-4 sm:-mt-12 sm:px-8 sm:pb-7">
          {seen && (
            <DialogueBox
              key={run}
              lines={SCRIPT}
              speaker="魔王 Mowwaa"
              portrait={false}
              controls
              className="w-full max-w-[760px]"
              onLineChange={setLine}
              onTypingChange={setTalking}
              onChoose={() => {
                setPact(true)
                award('friend')
              }}
              onComplete={() => {
                setDone(true)
                award('teatime')
              }}
            />
          )}
        </div>

        {pact && <PactSeal className="absolute top-14 right-[clamp(40px,13%,136px)] z-30 w-[clamp(54px,9vw,78px)]" />}
      </div>
      <div className="flex min-h-9 items-center justify-center">
        {done ? (
          <Button size="sm" variant="paper" sfx="もう一回!" icon={<Icon name="crown" size={16} tone="line" />} onClick={replay}>
            再次谒见
          </Button>
        ) : (
          <p className="m-0 inline-flex items-center gap-2 text-[13px] text-mute">
            <span aria-hidden="true" className="text-pop">✦</span>
            点击对话框，或按 Enter 继续
            <span aria-hidden="true" className="text-pop">✦</span>
          </p>
        )}
      </div>
    </section>
  )
}

/* ───────────── 坑 ───────────── */

export function Fandom() {
  return (
    <section aria-labelledby="fandom" className="grid gap-5">
      <SectionTitle id="fandom" icon="map" kicker="fandom">
        坑
      </SectionTitle>
      <Reveal from="up">
        <Card bodyClassName="gap-5 px-5 pt-5 pb-6 sm:px-7 lg:grid-cols-[1.2fr_1fr] lg:gap-0">
          <div className="grid content-start gap-3 lg:pr-8">
            <h3 className="ui-head m-0 flex items-center gap-2 text-[17px]">
              <Icon name="crown" size={20} />
              偶像大师 · 爱之序列
            </h3>
            <ol className="m-0 flex list-none flex-wrap items-start gap-x-1 gap-y-3 p-0">
              {imasOrder.map((b, i) => (
                <li key={b.name} className="flex items-start gap-1">
                  {i > 0 && (
                    <span aria-label={b.tie ? '等于' : '大于'} className="ui-head px-1 pt-1 text-[18px] leading-none text-accent">
                      {b.tie ? '=' : '>'}
                    </span>
                  )}
                  <span className="grid justify-items-center gap-1">
                    <Badge variant={i === 0 ? 'accent' : i === 1 ? 'pop' : 'paper'} className="px-3 py-1.5 text-[15px]">
                      {i === 0 && <Heart className="mr-0.5 [&_path:first-child]:fill-white" />}
                      {b.name}
                    </Badge>
                    <span className="text-[11px] leading-none text-mute">{b.full}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="grid content-start gap-3 border-t-2 border-dashed border-accent/25 pt-5 lg:border-t-0 lg:border-l-2 lg:pt-0 lg:pl-8">
            <h3 className="ui-head m-0 flex items-center gap-2 text-[17px]">
              <Icon name="sword" size={20} />
              其他的坑
            </h3>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {fandoms.map((f) => (
                <li key={f.label}>
                  <Badge variant={f.strong ? 'ink' : 'paper'} className="px-3 py-1.5 text-[14px]">
                    {f.strong && <Icon name="fire" size={14} tone="line" />}
                    {f.label}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </Reveal>
    </section>
  )
}

/* ───────────── 推し: gacha ───────────── */

export function Oshi() {
  const wide = useMedia('(min-width: 640px)')
  const met = useRef(new Set<string>())
  const [count, setCount] = useState(0)

  const landed = (o: (typeof oshi)[number]) => {
    if (met.current.has(o.id)) return
    met.current.add(o.id)
    const n = met.current.size
    setCount(n)
    if (n < oshi.length) {
      unlockAchievement({
        heading: '召唤成功', // not a 称号: only the full set counts toward 称号 x/8
        title: `召唤：${o.name}`,
        description: o.brand,
        icon: trophyIcon('heart'),
        next: { value: n, max: oshi.length, label: '推し图鉴' },
        duration: 3200,
        sfx: false,
      })
    } else award('oshi')
  }

  return (
    <section aria-labelledby="oshi" className="grid gap-5">
      <SectionTitle id="oshi" icon="heart" kicker="my oshi">
        推し
      </SectionTitle>
      <p className="m-0 text-[14px] text-mute">点击卡牌，召唤魔王的推し。</p>
      <div className="flex flex-wrap items-start justify-center gap-x-4 gap-y-6 sm:gap-x-8">
        {oshi.map((o) => (
          <GachaCard
            key={o.id}
            rarity={o.rarity}
            title={o.name}
            subtitle={o.brand}
            size={wide ? 'md' : 'sm'}
            backLabel="召唤"
            sfx={o.rarity === 'SSR' ? '最推し!!' : '推し!'}
            art={<OshiArt glyph={o.glyph} heart={o.heart} ssr={o.rarity === 'SSR'} img={o.img} />}
            onLanded={() => landed(o)}
          />
        ))}
      </div>
      <div className="flex justify-center">
        <Badge variant={count === oshi.length ? 'accent' : 'paper'}>
          推し图鉴 {count} / {oshi.length}
        </Badge>
      </div>
    </section>
  )
}

/* ───────────── 画廊 ───────────── */

export function Gallery() {
  const [open, setOpen] = useState<number | null>(null)
  const [missing, setMissing] = useState<Record<string, boolean>>({})
  const [last, setLast] = useState(0)
  const show = (i: number) => {
    setLast(i)
    setOpen(i)
    award('connoisseur')
  }
  const key = (i: number) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      show(i)
    }
  }
  const g = gallery[last]
  return (
    <section aria-labelledby="gallery" className="grid gap-5">
      <SectionTitle id="gallery" icon="magic" kicker="gallery">
        魔王的画
      </SectionTitle>
      {/* phones / tablets: the card across the top, the two drawings side by side below.
          lg: one row; each tile grows in proportion to its picture's aspect ratio (the basis
          covers the card's padding + border), so every picture ends up the same height, uncropped. */}
      <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:flex lg:items-start">
        {gallery.map((item, i) => (
          <Reveal
            key={item.src}
            from="up"
            delay={i * 90}
            className={cn('min-w-0', item.w > item.h && 'col-span-2')}
            style={{ flex: `${item.w / item.h} 1 calc(20px + 2 * var(--ui-bw))` }}
          >
            <Card
              interactive
              tilt={item.w > item.h ? 4 : 7}
              role="button"
              tabIndex={0}
              aria-label={`查看：${item.caption}`}
              onClick={() => show(i)}
              onKeyDown={key(i)}
              className="cursor-zoom-in"
              bodyClassName="gap-2 px-2.5 pt-2.5 pb-3"
            >
              <span className="ui-r relative block overflow-hidden">
                {missing[item.src] ? (
                  <span
                    className="ui-r grid place-items-center border-2 border-dashed border-accent/40 bg-canvas p-2 text-center text-[11px] leading-snug text-mute"
                    style={{ aspectRatio: `${item.w} / ${item.h}` }}
                  >
                    <span>
                      <Icon name="sparkle" size={22} tone="line" className="mx-auto mb-1 block text-accent" />
                      把图片放到
                      <br />
                      <code>
                        public{item.src.slice(0, item.src.lastIndexOf('/') + 1)}
                        <br />
                        {item.src.slice(item.src.lastIndexOf('/') + 1)}
                      </code>
                    </span>
                  </span>
                ) : (
                  <ImageLoader
                    src={pub(item.src)}
                    alt={item.alt}
                    width={item.w}
                    height={item.h}
                    fit="cover"
                    reveal="ink"
                    delay={i * 120}
                    onError={() => setMissing((m) => ({ ...m, [item.src]: true }))}
                  />
                )}
              </span>
              <span className="ui-head text-center text-[14px]">{item.caption}</span>
            </Card>
          </Reveal>
        ))}
      </div>
      <Dialog
        open={open !== null}
        onOpenChange={(v) => !v && setOpen(null)}
        title={g.caption}
        sfx="素敵!"
        className={g.w > g.h ? 'w-[min(900px,100%)]' : 'w-[min(680px,100%)]'}
      >
        {missing[g.src] ? (
          <p className="m-0 text-mute">（图片还没放进来：public{g.src}）</p>
        ) : (
          <img src={pub(g.src)} alt={g.alt} width={g.w} height={g.h} className="ui-r mx-auto block h-auto max-h-[72svh] w-auto max-w-full object-contain" />
        )}
      </Dialog>
    </section>
  )
}

/* ───────────── NG ───────────── */

export function NG() {
  const [ref, seen] = useSeen<HTMLDivElement>(0.6)
  useEffect(() => {
    if (!seen) return
    const t = window.setTimeout(() => award('manners'), 900)
    return () => clearTimeout(t)
  }, [seen])
  return (
    <section aria-labelledby="ng" className="grid content-start gap-5">
      <SectionTitle id="ng" icon="skull" kicker="notice">
        NG
      </SectionTitle>
      <div ref={ref} className="min-h-[150px]">
        {seen && (
          <Alert variant="danger" sfx="地雷" animate>
            <AlertTitle>以下话题，请勿带进魔王城</AlertTitle>
            <AlertDescription>
              <ul className="m-0 mt-1.5 flex list-none flex-wrap gap-2 p-0">
                {ng.map((x) => (
                  <li key={x}>
                    <Badge variant="paper" className="px-3 py-1.5 text-[14px]">
                      ✕ {x}
                    </Badge>
                  </li>
                ))}
              </ul>
              <p className="m-0 mt-2.5 text-[13px]">感谢理解。</p>
            </AlertDescription>
          </Alert>
        )}
      </div>
    </section>
  )
}

/* ───────────── 联络 ───────────── */

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // http or an old webview: fall back to a hidden textarea
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.append(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}

export function Contact() {
  const [copied, setCopied] = useState<string | null>(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const qq = contacts.find((c) => c.qr)
  const [qrOpen, setQrOpen] = useState(false)
  const copy = async (id: string, value: string) => {
    if (!(await copyText(value))) return
    setCopied(id)
    award('contact')
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(null), 1600)
  }
  return (
    <section id="contact" aria-labelledby="contact-title" className="grid scroll-mt-24 content-start gap-5">
      <SectionTitle id="contact-title" icon="bell" kicker="contact">
        联络魔王
      </SectionTitle>
      <Reveal from="up" className="relative mt-8">
        <Card bodyClassName="justify-items-center gap-5 px-4 pt-11 pb-5 sm:px-6">
          <ul className="m-0 grid w-full list-none gap-3 p-0 sm:grid-cols-2">
            {contacts.map((c) => (
              <li key={c.id} className="ui-border-thin ui-r flex items-center gap-3 bg-canvas py-2.5 pr-2.5 pl-4">
                <span className="grid min-w-0 flex-1">
                  <span className="text-[12px] leading-tight text-mute">{c.label}</span>
                  <span className="ojou-script truncate text-[21px] leading-tight text-accent">{c.value}</span>
                </span>
                {c.qr ? (
                  <Button size="icon" variant="paper" sfx={false} aria-haspopup="dialog" aria-label={`查看 ${c.label} 好友二维码`} onClick={() => setQrOpen(true)}>
                    <Icon name="arrow-right" size={18} tone="line" />
                  </Button>
                ) : (
                  c.href && (
                    <ButtonLink href={c.href} target="_blank" rel="noopener noreferrer" size="icon" variant="paper" sfx={false} aria-label={`打开 ${c.label}：${c.value}`}>
                      <Icon name="arrow-right" size={18} tone="line" />
                    </ButtonLink>
                  )
                )}
                <Button size="sm" variant={copied === c.id ? 'accent' : 'paper'} sfx="コピー!" aria-label={`复制 ${c.label}：${c.value}`} onClick={() => copy(c.id, c.value)}>
                  {copied === c.id ? '已复制' : '复制'}
                </Button>
              </li>
            ))}
          </ul>
          <span className="sr-only" aria-live="polite">
            {copied ? '已复制到剪贴板' : ''}
          </span>
        </Card>
        <Bow className="ojou-sway pointer-events-none absolute -top-9 left-1/2 z-10 w-24 -translate-x-1/2" />
      </Reveal>
      {qq?.qr && (
        <Dialog
          open={qrOpen}
          onOpenChange={setQrOpen}
          title="加魔王为 QQ 好友"
          description="用 QQ 扫一扫。在手机上看的话，可以长按保存图片再识别，或者直接复制 QQ 号。"
          sfx="よろしく!"
          className="w-[min(440px,100%)]"
          footer={
            <Button size="sm" variant={copied === qq.id ? 'accent' : 'paper'} sfx="コピー!" onClick={() => copy(qq.id, qq.value)}>
              {copied === qq.id ? '已复制' : `复制 QQ 号 ${qq.value}`}
            </Button>
          }
        >
          <img
            src={pub(qq.qr)}
            alt={`QQ 好友二维码：魔王，QQ ${qq.value}`}
            width={765}
            height={1347}
            className="ui-r ui-border-thin mx-auto block h-auto max-h-[58svh] w-auto max-w-full bg-white"
          />
        </Dialog>
      )}
    </section>
  )
}
