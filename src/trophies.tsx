import { useSyncExternalStore } from 'react'
import { Icon } from '@/components/ui/icon'
import type { IconName } from '@/components/ui/icon'
import { unlockAchievement } from '@/components/ui/use-achievement'
import type { Achievement } from '@/components/ui/use-achievement'

/* The page's achievements. award(id) shows the banner once per visit; useTrophies() lists what is unlocked. */

type Trophy = Omit<Achievement, 'icon'> & { icon: IconName; hint: string }

export const TROPHIES = {
  welcome: { title: '勇者来访', description: '踏入了魔王城', points: 10, icon: 'crown', hint: '来访即可' },
  teatime: { title: '谒见魔王', description: '听完了魔王的自我介绍', points: 20, icon: 'scroll', hint: '听完自我介绍' },
  friend: { title: '缔结契约', description: '成为了魔王的同伴', points: 50, icon: 'heart', hint: '回应魔王的邀请' },
  oshi: { title: '推し图鉴 · 完成', description: '召唤出了魔王的三位推し', points: 100, icon: 'gem', hint: '翻开全部推し卡' },
  connoisseur: { title: '艺术鉴赏家', description: '仔细欣赏了魔王的画', points: 30, icon: 'sparkle', hint: '点开一幅画' },
  manners: { title: '遵守禁令', description: '认真读完了 NG', points: 20, icon: 'shield', hint: '读一读 NG' },
  contact: { title: '联络方式 GET', description: '拿到了魔王的联络方式', points: 30, icon: 'key', hint: '复制一个联络方式' },
  finale: { title: '读到最后的人', description: '把魔王城逛完了', points: 50, icon: 'trophy', hint: '看到页尾' },
} satisfies Record<string, Trophy>

export type TrophyId = keyof typeof TROPHIES
export const TROPHY_IDS = Object.keys(TROPHIES) as TrophyId[]

let got: ReadonlySet<TrophyId> = new Set()
const subs = new Set<() => void>()

export const trophyIcon = (name: IconName) => <Icon name={name} size={24} tone="line" />

/** Unlock once; later calls are ignored. */
export function award(id: TrophyId) {
  if (got.has(id)) return
  got = new Set([...got, id])
  subs.forEach((f) => f())
  const { icon, hint: _hint, ...t } = TROPHIES[id]
  unlockAchievement({ ...t, icon: trophyIcon(icon) })
}

const subscribe = (f: () => void) => {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}
const snap = () => got

export const useTrophies = () => useSyncExternalStore(subscribe, snap, snap)
