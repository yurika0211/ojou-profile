import { clsx } from 'clsx'
import type { ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** shadcn-style class combiner: conditional classes + Tailwind conflict resolution.
 *  The ui-* token utilities are unknown to tailwind-merge, so they are always kept. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Files in public/ are written as '/img/x.jpg' (see src/data.ts). This points such a path at
 *  wherever the site is served from: the domain root, or a sub-path like GitHub Pages' /<repo>/.
 *  Full URLs (https:, data:, //host) are returned as they are. */
export function pub(path: string) {
  return path.startsWith('/') && !path.startsWith('//') ? import.meta.env.BASE_URL + path.slice(1) : path
}
