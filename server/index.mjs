import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bearer, handleOptions, readBody, sendJson } from './httpUtil.mjs'
import { dispatchPair } from './pairHandlers.mjs'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const root = join(__dirname, '..')
const dist = join(root, 'dist')
const port = Number(process.env.PORT || 8787)
const isProd = process.env.NODE_ENV === 'production'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

async function handleApi(req, res, url) {
  if (handleOptions(req, res)) return
  const body = ['POST', 'PUT', 'PATCH'].includes(req.method || '') ? await readBody(req) : {}
  const result = await dispatchPair(req, url.pathname, bearer(req), body)
  return sendJson(res, result.status, result.body)
}

async function serveStatic(req, res, url) {
  if (!isProd) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('API only in development. Use Vite on :5173')
    return
  }

  let pathname = decodeURIComponent(url.pathname)
  if (pathname === '/') pathname = '/index.html'
  const safe = normalize(pathname).replace(/^(\.\.[/\\])+/, '')
  const filePath = join(dist, safe)

  if (!filePath.startsWith(dist)) {
    res.writeHead(403).end()
    return
  }

  try {
    const info = await stat(filePath)
    if (info.isDirectory()) throw new Error('dir')
    const type = MIME[extname(filePath)] || 'application/octet-stream'
    res.writeHead(200, { 'content-type': type })
    createReadStream(filePath).pipe(res)
  } catch {
    const index = join(dist, 'index.html')
    const html = await readFile(index)
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end(html)
  }
}

export default async function handler(req, res) {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url)
      return
    }
    await serveStatic(req, res, url)
  } catch (error) {
    console.error(error)
    if (!res.headersSent) sendJson(res, 500, { error: 'server_error' })
  }
}

const server = createServer((req, res) => {
  void handler(req, res)
})

if (process.env.VERCEL !== '1') {
  server.listen(port, '0.0.0.0', () => {
    console.log(`nastroenie-dnya server on :${port} (${isProd ? 'prod' : 'api-dev'})`)
  })
}
