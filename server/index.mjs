import { createServer } from 'node:http'
import { randomBytes, randomUUID } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sql } from './db.mjs'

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

function sendJson(res, status, body) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(payload)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => {
      chunks.push(chunk)
      if (chunks.reduce((n, c) => n + c.length, 0) > 32_000) {
        reject(new Error('body too large'))
        req.destroy()
      }
    })
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(new Error('invalid json'))
      }
    })
    req.on('error', reject)
  })
}

function makeCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = randomBytes(6)
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

function makeToken() {
  return randomBytes(24).toString('base64url')
}

function normalizeName(value) {
  return String(value ?? '')
    .trim()
    .slice(0, 32)
}

function normalizeActivity(value) {
  return String(value ?? '')
    .trim()
    .slice(0, 80)
}

function normalizeNote(value) {
  return String(value ?? '')
    .trim()
    .slice(0, 140)
}

function normalizeMoodId(value) {
  const allowed = new Set([
    'joy',
    'calm',
    'neutral',
    'sad',
    'tired',
    'anxious',
    'inspired',
    'irritated',
  ])
  if (value == null || value === '') return null
  return allowed.has(value) ? value : null
}

function bearer(req) {
  const header = req.headers.authorization || ''
  const match = /^Bearer\s+(.+)$/i.exec(header)
  return match?.[1]?.trim() || ''
}

function mapMember(row) {
  return {
    id: row.id,
    name: row.display_name,
    moodId: row.mood_id,
    activity: row.activity || '',
    note: row.note || '',
    updatedAt: row.updated_at,
  }
}

async function getMemberByToken(token) {
  if (!token) return null
  const rows = await sql(
    `select m.*, r.code as room_code
     from members m
     join rooms r on r.id = m.room_id
     where m.token = $1
     limit 1`,
    [token],
  )
  return rows[0] ?? null
}

async function presenceFor(member) {
  const others = await sql(
    `select * from members where room_id = $1 and id <> $2 order by created_at asc limit 1`,
    [member.room_id, member.id],
  )
  return {
    code: member.room_code,
    sync: 'server',
    me: mapMember(member),
    partner: others[0] ? mapMember(others[0]) : null,
  }
}

async function handleApi(req, res, url) {
  if (url.pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true })
  }

  if (url.pathname === '/api/pair/create' && req.method === 'POST') {
    const body = await readBody(req)
    const name = normalizeName(body.name) || 'Я'
    let code = makeCode()
    for (let i = 0; i < 5; i++) {
      const clash = await sql('select 1 from rooms where code = $1 limit 1', [code])
      if (clash.length === 0) break
      code = makeCode()
    }
    const roomId = randomUUID()
    const memberId = randomUUID()
    const token = makeToken()
    await sql('insert into rooms (id, code) values ($1, $2)', [roomId, code])
    await sql(
      `insert into members (id, room_id, display_name, token)
       values ($1, $2, $3, $4)`,
      [memberId, roomId, name, token],
    )
    return sendJson(res, 201, { code, memberId, token, name, sync: 'server' })
  }

  if (url.pathname === '/api/pair/join' && req.method === 'POST') {
    const body = await readBody(req)
    const code = String(body.code ?? '')
      .trim()
      .toUpperCase()
    const name = normalizeName(body.name) || 'Пара'
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      return sendJson(res, 400, { error: 'bad_code' })
    }
    const rooms = await sql('select * from rooms where code = $1 limit 1', [code])
    const room = rooms[0]
    if (!room) return sendJson(res, 404, { error: 'not_found' })
    const members = await sql('select id from members where room_id = $1', [room.id])
    if (members.length >= 2) return sendJson(res, 409, { error: 'full' })
    const memberId = randomUUID()
    const token = makeToken()
    await sql(
      `insert into members (id, room_id, display_name, token)
       values ($1, $2, $3, $4)`,
      [memberId, room.id, name, token],
    )
    return sendJson(res, 201, { code, memberId, token, name, sync: 'server' })
  }

  if (url.pathname === '/api/pair/presence' && req.method === 'GET') {
    const member = await getMemberByToken(bearer(req))
    if (!member) return sendJson(res, 401, { error: 'unauthorized' })
    return sendJson(res, 200, await presenceFor(member))
  }

  if (url.pathname === '/api/pair/presence' && req.method === 'PUT') {
    const member = await getMemberByToken(bearer(req))
    if (!member) return sendJson(res, 401, { error: 'unauthorized' })
    const body = await readBody(req)
    const moodId = normalizeMoodId(body.moodId)
    const activity = normalizeActivity(body.activity)
    const note = normalizeNote(body.note)
    const rows = await sql(
      `update members
       set mood_id = $1,
           activity = $2,
           note = $3,
           updated_at = now()
       where id = $4
       returning *, (select code from rooms where id = room_id) as room_code`,
      [moodId, activity, note, member.id],
    )
    return sendJson(res, 200, await presenceFor(rows[0]))
  }

  if (url.pathname === '/api/pair/leave' && req.method === 'POST') {
    const member = await getMemberByToken(bearer(req))
    if (!member) return sendJson(res, 401, { error: 'unauthorized' })
    await sql('delete from members where id = $1', [member.id])
    const left = await sql('select count(*)::int as n from members where room_id = $1', [
      member.room_id,
    ])
    if ((left[0]?.n ?? 0) === 0) {
      await sql('delete from rooms where id = $1', [member.room_id])
    }
    return sendJson(res, 200, { ok: true })
  }

  return sendJson(res, 404, { error: 'not_found' })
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

const server = createServer(async (req, res) => {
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
})

server.listen(port, '0.0.0.0', () => {
  console.log(`nastroenie-dnya server on :${port} (${isProd ? 'prod' : 'api-dev'})`)
})
