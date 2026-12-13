import { existsSync } from 'node:fs'
import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { basename, dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Dev server only: lets the player's 打轴 tool (src/components/ojou/lrc-timer.tsx) save an
 *  .lrc under public/music/. The file it replaces is copied to <name>.lrc.bak the first time.
 *  The custom header makes browsers ask first (CORS), so other sites can't post here. */
function saveLyrics(): Plugin {
  return {
    name: 'ojou-save-lyrics',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__save-lrc', (req, res) => {
        const fail = (code: number, msg: string) => {
          res.statusCode = code
          res.end(msg)
        }
        if (req.method !== 'POST' || req.headers['x-ojou-lrc'] !== '1') return fail(405, 'POST only')
        let body = ''
        req.setEncoding('utf8')
        req.on('data', (chunk: string) => {
          body += chunk
          if (body.length > 1_000_000) req.destroy()
        })
        req.on('end', async () => {
          let path: unknown, text: unknown
          try {
            ;({ path, text } = JSON.parse(body))
          } catch {
            return fail(400, '请求内容不是 JSON')
          }
          const pub = server.config.publicDir
          const music = resolve(pub, 'music')
          const file = typeof path === 'string' ? resolve(pub, `.${path}`) : ''
          // a named .lrc somewhere inside public/music/ (no hidden files, nothing outside)
          if (typeof text !== 'string' || !file.startsWith(music + sep) || !/^[^.].*\.lrc$/.test(basename(file))) {
            return fail(400, '只能保存到 public/music/ 下的 .lrc')
          }
          try {
            await mkdir(dirname(file), { recursive: true })
            let backup: string | undefined
            if (existsSync(file) && !existsSync(`${file}.bak`)) {
              await copyFile(file, `${file}.bak`)
              backup = relative(server.config.root, `${file}.bak`)
            }
            await writeFile(file, text, 'utf8')
            res.setHeader('content-type', 'application/json')
            res.end(JSON.stringify({ file: relative(server.config.root, file), backup }))
          } catch (e) {
            fail(500, e instanceof Error ? e.message : String(e))
          }
        })
      })
    },
  }
}

export default defineConfig({
  // relative paths: the build works at the domain root and under a sub-path (GitHub Pages: /<repo>/)
  base: './',
  plugins: [react(), tailwindcss(), saveLyrics()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
