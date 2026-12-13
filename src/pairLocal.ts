import type { MoodId } from './moods'
import type { PairSession, PresencePerson, PresenceSnapshot } from './pairTypes'

const ROOM_KEY = 'nastroenie-dnya:local-rooms:v1'

interface LocalMember {
  id: string
  name: string
  token: string
  moodId: MoodId | null
  activity: string
  note: string
  updatedAt: string
}

interface LocalRoom {
  code: string
  members: LocalMember[]
}

function loadRooms(): LocalRoom[] {
  try {
    const raw = localStorage.getItem(ROOM_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as LocalRoom[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveRooms(rooms: LocalRoom[]) {
  localStorage.setItem(ROOM_KEY, JSON.stringify(rooms))
}

function code() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)]
  return out
}

function id() {
  return crypto.randomUUID()
}

function token() {
  const bytes = crypto.getRandomValues(new Uint8Array(18))
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function toPerson(member: LocalMember): PresencePerson {
  return {
    id: member.id,
    name: member.name,
    moodId: member.moodId,
    activity: member.activity,
    note: member.note,
    updatedAt: member.updatedAt,
  }
}

function snapshot(room: LocalRoom, me: LocalMember): PresenceSnapshot {
  const partner = room.members.find((member) => member.id !== me.id) ?? null
  return {
    code: room.code,
    sync: 'local-demo',
    me: toPerson(me),
    partner: partner ? toPerson(partner) : null,
  }
}

export function localCreate(name: string): { session: PairSession; presence: PresenceSnapshot } {
  const rooms = loadRooms()
  const room: LocalRoom = {
    code: code(),
    members: [
      {
        id: id(),
        name: name.trim().slice(0, 32) || 'Я',
        token: token(),
        moodId: null,
        activity: '',
        note: '',
        updatedAt: new Date().toISOString(),
      },
    ],
  }
  rooms.push(room)
  saveRooms(rooms)
  const me = room.members[0]
  return {
    session: {
      code: room.code,
      memberId: me.id,
      token: me.token,
      name: me.name,
      sync: 'local-demo',
    },
    presence: snapshot(room, me),
  }
}

export function localJoin(
  joinCode: string,
  name: string,
): { session: PairSession; presence: PresenceSnapshot } {
  const rooms = loadRooms()
  const normalized = joinCode.trim().toUpperCase()
  const room = rooms.find((item) => item.code === normalized)
  if (!room) throw new Error('not_found')
  if (room.members.length >= 2) throw new Error('full')
  const me: LocalMember = {
    id: id(),
    name: name.trim().slice(0, 32) || 'Пара',
    token: token(),
    moodId: null,
    activity: '',
    note: '',
    updatedAt: new Date().toISOString(),
  }
  room.members.push(me)
  saveRooms(rooms)
  return {
    session: {
      code: room.code,
      memberId: me.id,
      token: me.token,
      name: me.name,
      sync: 'local-demo',
    },
    presence: snapshot(room, me),
  }
}

export function localPresence(sessionToken: string): PresenceSnapshot {
  const rooms = loadRooms()
  for (const room of rooms) {
    const me = room.members.find((member) => member.token === sessionToken)
    if (me) return snapshot(room, me)
  }
  throw new Error('unauthorized')
}

export function localUpdatePresence(
  sessionToken: string,
  patch: { moodId: MoodId | null; activity: string; note: string },
): PresenceSnapshot {
  const rooms = loadRooms()
  for (const room of rooms) {
    const me = room.members.find((member) => member.token === sessionToken)
    if (!me) continue
    me.moodId = patch.moodId
    me.activity = patch.activity.trim().slice(0, 80)
    me.note = patch.note.trim().slice(0, 140)
    me.updatedAt = new Date().toISOString()
    saveRooms(rooms)
    return snapshot(room, me)
  }
  throw new Error('unauthorized')
}

export function localLeave(sessionToken: string) {
  const rooms = loadRooms()
    .map((room) => ({
      ...room,
      members: room.members.filter((member) => member.token !== sessionToken),
    }))
    .filter((room) => room.members.length > 0)
  saveRooms(rooms)
}
