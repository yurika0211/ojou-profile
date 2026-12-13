/* All the page's words in one place — edit here, the layout follows. */

export const profile = {
  name: 'Mowwaa',
  pName: '魔王P',
  tantou: '久川凪担当',
  qq: '775202202',
  born: '06',
  mbti: 'INTP',
  ip: '长春 · 大连',
  avatar: '/img/avatar.jpg',
  /** Rotating tagline under the name. */
  taglines: ['偶像大师 P', '火焰纹章沉迷中', '玩娃者', '单机 / 主机玩家', '绘画苦手（自称）'],
}

/** About me: a character sheet. */
export const sheet: { k: string; v: string; note?: string }[] = [
  { k: '名前', v: 'Mowwaa' },
  { k: '称号', v: '魔王P · 久川凪担当' },
  { k: '属性', v: '06 / INTP' },
  { k: '领地', v: 'ip 长春 · 大连' },
  { k: '嗜好', v: '玩娃者 · 单机' },
  { k: '弱点', v: '绘画苦手', note: '（但画廊里都是魔王亲笔）' },
]

/** 坑: the idolmaster brands in order of love. `tie` = equal to the previous one. */
export const imasOrder: { name: string; full: string; tie?: boolean }[] = [
  { name: '灰灰', full: 'Cinderella Girls' },
  { name: '学马', full: '学园偶像大师' },
  { name: '本家', full: '765PRO' },
  { name: '闪彩', full: 'Shiny Colors' },
  { name: '百万', full: 'Million Live!', tie: true },
]

export const fandoms: { label: string; strong?: boolean }[] = [
  { label: '邦多利' },
  { label: '火焰纹章系列沉迷爱好者', strong: true },
  { label: '单机游戏' },
  { label: '主机游戏' },
  { label: '喜欢韩蕾系' },
  { label: 'EDM HDM' },
]

/** 推し: dealt as gacha cards. `heart` = the ♡ from the original card.
 *  `img` (optional): a picture for the medallion, e.g. put a file at public/img/oshi/nagi.jpg
 *  and add `img: '/img/oshi/nagi.jpg'`. Without it (or if the file is missing) the card shows `glyph`. */
export const oshi: { id: string; glyph: string; name: string; brand: string; heart: boolean; rarity: 'SSR' | 'SR'; img?: string }[] = [
  { id: 'nagi', glyph: '凪', name: '久川凪', brand: '灰灰 · 担当', heart: true, rarity: 'SSR', img: '/img/oshi/nagi.png' },
  { id: 'hiro', glyph: '广', name: '筱泽广', brand: '学马', heart: true, rarity: 'SSR', img: '/img/oshi/hiro.png' },
  { id: 'mano', glyph: '真乃', name: '羊 真乃', brand: '闪彩', heart: false, rarity: 'SR', img: '/img/oshi/mano.png' },
]

/** Playful self-assessed stats. Change freely. */
export const stats: { label: string; value: number; rank: string }[] = [
  { label: '偶像大师浓度', value: 97, rank: 'S' },
  { label: '火纹沉迷度', value: 94, rank: 'S' },
  { label: '单机 / 主机游戏力', value: 82, rank: 'A' },
  { label: '玩娃力', value: 78, rank: 'A' },
  { label: '画力（自称苦手）', value: 18, rank: '?' },
]

/** Files live in public/img/. `w` / `h` = the picture's pixel size (sets the tile's shape). */
export const gallery: { src: string; alt: string; caption: string; w: number; h: number }[] = [
  { src: '/img/meishi.jpg', alt: '魔王P 名片：粉色蛋糕与蝴蝶结背景，写着“魔王P · 久川凪担当”', caption: '魔王P 名片', w: 1600, h: 1030 },
  { src: '/img/art-1.jpg', alt: 'Mowwaa 的画：玫瑰窗前戴礼帽的两位少女，身边围着三个Q版小人', caption: '作品 · 其一', w: 1280, h: 1690 },
  { src: '/img/art-2.jpg', alt: 'Mowwaa 的画：粉色调，两位少女相拥，两角各有一个Q版小人', caption: '作品 · 其二', w: 1280, h: 1694 },
]

/** 歌单。登记一行就会出现在「魔王的歌单」里。
 *  - `id`：随便起、不重复的英文名（用来记住播放到哪）
 *  - `src`：音乐文件（mp3 / m4a / ogg / flac 都行），文件名最好用英文和数字
 *  - `lrc`：歌词，可选。带 [mm:ss.xx] 时间的 .lrc 会跟着歌滚动；同一时间写两行，第二行当翻译显示在下面。
 *    没有时间的纯文本（.txt / .md）也行，只是不会滚动
 *  - `cover`：封面，可选，正方形图片，显示在唱片中间
 *
 *  两种放法：
 *  - 可以公开的歌（免费、有授权）：文件放 public/music/free/，登记在下面的 songs 里，会跟网站一起上传。
 *  - 只自己听的歌：文件放 public/music/，登记在 src/songs.local.ts（照着下面的格式写
 *    `export const songs: Song[] = [...]`）。public/music/（free/ 除外）和 songs.local.ts
 *    都在 .gitignore 里，不会上传，
 *    所以 GitHub Pages 上的网页里不会有这些歌，本机 npm run dev 照常能听。
 *  一首歌都没有的时候，正式网页里整块不出现。 */
export type Song = { id: string; title: string; artist: string; src: string; lrc?: string; cover?: string }

const publicSongs: Song[] = [
  // { id: 'song1', title: '歌名', artist: '歌手', src: '/music/free/song1.mp3', lrc: '/music/free/song1.lrc' },
  {
    id: '37-5c-fantasy',
    title: '37.5℃のファンタジー',
    artist: 'スリーズブーケ',
    src: '/music/free/37-5c-fantasy.mp3',
    lrc: '/music/free/37-5c-fantasy.lrc',
    cover: '/music/free/37-5c-fantasy.jpg',
  },
  {
    id: 'do-the-idol',
    title: 'Do the IDOL!! ～断崖綿壁チュパカブラ～',
    artist: '小岩井ことり、郁原ゆう、伊藤美来、斉藤佑圭、Machico',
    src: '/music/free/do-the-idol.mp3',
    lrc: '/music/free/do-the-idol.lrc',
    cover: '/music/free/do-the-idol.jpg',
  },
]

// src/songs.local.ts is optional: when it is missing (e.g. on GitHub) this finds nothing
const localSongs = Object.values(import.meta.glob<{ songs: Song[] }>('./songs.local.ts', { eager: true })).flatMap((m) => m.songs)

export const songs: Song[] = [...publicSongs, ...localSongs]

export const ng = ['内娱', '第五人格', '大众雷点']

/** `href` = the → 传送门 button; `qr` = the 传送门 opens this QR code instead.
 *  bilibili / 小红书 point at a search for now: swap in the profile links
 *  (https://space.bilibili.com/<UID>, https://www.xiaohongshu.com/user/profile/<ID>). */
export const contacts: { id: string; label: string; value: string; href?: string; qr?: string }[] = [
  { id: 'qq', label: 'QQ', value: '775202202', qr: '/img/qq-qr.jpg' },
  { id: 'bili', label: 'bilibili', value: 'Mowwaa', href: 'https://search.bilibili.com/upuser?keyword=Mowwaa' },
  { id: 'xhs', label: '小红书', value: 'Mowwaa', href: 'https://www.xiaohongshu.com/search_result?keyword=Mowwaa' },
  { id: 'x', label: 'X', value: 'Nonoruw', href: 'https://x.com/Nonoruw' },
]
