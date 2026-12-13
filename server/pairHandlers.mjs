import { randomBytes, randomUUID } from 'node:crypto'
import { sql } from './db.mjs'

const createHits = new Map()
const CREATE_LIMIT = 20
const CREATE_WINDOW_MS = 60_000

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

function clientKey(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim()
  }
  return req.socket?.remoteAddress || 'unknown'
}

function rateLimited(req) {
  const key = clientKey(req)
  const now = Date.now()
  const hits = (createHits.get(key) || []).filter((t) => now - t < CREATE_WINDOW_MS)
  if (hits.length >= CREATE_LIMIT) {
    createHits.set(key, hits)
    return true
  }
  hits.push(now)
  createHits.set(key, hits)
  return false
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

/** @returns {Promise<{ status: number, body: object }>} */
export async function dispatchPair(req, pathname, token, body) {
  if (pathname === '/api/health' && req.method === 'GET') {
    return { status: 200, body: { ok: true } }
  }

  if (pathname === '/api/pair/create' && req.method === 'POST') {
    if (rateLimited(req)) return { status: 429, body: { error: 'rate_limited' } }
    const name = normalizeName(body.name) || 'Я'
    let code = makeCode()
    for (let i = 0; i < 5; i++) {
      const clash = await sql('select 1 from rooms where code = $1 limit 1', [code])
      if (clash.length === 0) break
      code = makeCode()
    }
    const roomId = randomUUID()
    const memberId = randomUUID()
    const memberToken = makeToken()
    await sql('insert into rooms (id, code) values ($1, $2)', [roomId, code])
    await sql(
      `insert into members (id, room_id, display_name, token)
       values ($1, $2, $3, $4)`,
      [memberId, roomId, name, memberToken],
    )
    return {
      status: 201,
      body: { code, memberId, token: memberToken, name, sync: 'server' },
    }
  }

  if (pathname === '/api/pair/join' && req.method === 'POST') {
    if (rateLimited(req)) return { status: 429, body: { error: 'rate_limited' } }
    const code = String(body.code ?? '')
      .trim()
      .toUpperCase()
    const name = normalizeName(body.name) || 'Пара'
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      return { status: 400, body: { error: 'bad_code' } }
    }
    const rooms = await sql('select * from rooms where code = $1 limit 1', [code])
    const room = rooms[0]
    if (!room) return { status: 404, body: { error: 'not_found' } }
    const members = await sql('select id from members where room_id = $1', [room.id])
    if (members.length >= 2) return { status: 409, body: { error: 'full' } }
    const memberId = randomUUID()
    const memberToken = makeToken()
    await sql(
      `insert into members (id, room_id, display_name, token)
       values ($1, $2, $3, $4)`,
      [memberId, room.id, name, memberToken],
    )
    return {
      status: 201,
      body: { code, memberId, token: memberToken, name, sync: 'server' },
    }
  }

  if (pathname === '/api/pair/presence' && req.method === 'GET') {
    const member = await getMemberByToken(token)
    if (!member) return { status: 401, body: { error: 'unauthorized' } }
    return { status: 200, body: await presenceFor(member) }
  }

  if (pathname === '/api/pair/presence' && req.method === 'PUT') {
    const member = await getMemberByToken(token)
    if (!member) return { status: 401, body: { error: 'unauthorized' } }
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
    return { status: 200, body: await presenceFor(rows[0]) }
  }

  if (pathname === '/api/pair/leave' && req.method === 'POST') {
    const member = await getMemberByToken(token)
    if (!member) return { status: 401, body: { error: 'unauthorized' } }
    await sql('delete from members where id = $1', [member.id])
    const left = await sql('select count(*)::int as n from members where room_id = $1', [
      member.room_id,
    ])
    if ((left[0]?.n ?? 0) === 0) {
      await sql('delete from rooms where id = $1', [member.room_id])
    }
    return { status: 200, body: { ok: true } }
  }

  return { status: 404, body: { error: 'not_found' } }
}
