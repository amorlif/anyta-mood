import { apiUrl } from './apiBase'
import type { MoodId } from './moods'
import {
  localCreate,
  localJoin,
  localLeave,
  localPresence,
  localUpdatePresence,
} from './pairLocal'
import type { PairSession, PresenceSnapshot } from './pairTypes'

const SESSION_KEY = 'nastroenie-dnya:pair-session:v1'

export function loadSession(): PairSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as PairSession
  } catch {
    return null
  }
}

export function saveSession(session: PairSession | null) {
  if (!session) localStorage.removeItem(SESSION_KEY)
  else localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

async function apiAvailable(): Promise<boolean> {
  try {
    const res = await fetch(apiUrl('/api/health'), { cache: 'no-store' })
    return res.ok
  } catch {
    return false
  }
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers || {}),
    },
  })
  const body = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new Error(body.error || `http_${res.status}`)
  return body
}

export async function createPair(name: string): Promise<{
  session: PairSession
  presence: PresenceSnapshot
}> {
  if (await apiAvailable()) {
    const created = await apiJson<{
      code: string
      memberId: string
      token: string
      name: string
      sync: 'server'
    }>('/api/pair/create', {
      method: 'POST',
      body: JSON.stringify({ name }),
    })
    const session: PairSession = {
      code: created.code,
      memberId: created.memberId,
      token: created.token,
      name: created.name,
      sync: 'server',
    }
    saveSession(session)
    const presence = await fetchPresence(session)
    return { session, presence }
  }

  const local = localCreate(name)
  saveSession(local.session)
  return local
}

export async function joinPair(
  code: string,
  name: string,
): Promise<{ session: PairSession; presence: PresenceSnapshot }> {
  if (await apiAvailable()) {
    const joined = await apiJson<{
      code: string
      memberId: string
      token: string
      name: string
      sync: 'server'
    }>('/api/pair/join', {
      method: 'POST',
      body: JSON.stringify({ code, name }),
    })
    const session: PairSession = {
      code: joined.code,
      memberId: joined.memberId,
      token: joined.token,
      name: joined.name,
      sync: 'server',
    }
    saveSession(session)
    const presence = await fetchPresence(session)
    return { session, presence }
  }

  const local = localJoin(code, name)
  saveSession(local.session)
  return local
}

export async function fetchPresence(session: PairSession): Promise<PresenceSnapshot> {
  if (session.sync === 'local-demo') return localPresence(session.token)
  if (await apiAvailable()) {
    return apiJson<PresenceSnapshot>('/api/pair/presence', {
      headers: { authorization: `Bearer ${session.token}` },
    })
  }
  throw new Error('offline')
}

export async function pushPresence(
  session: PairSession,
  patch: { moodId: MoodId | null; activity: string; note: string },
): Promise<PresenceSnapshot> {
  if (session.sync === 'local-demo') {
    return localUpdatePresence(session.token, patch)
  }
  return apiJson<PresenceSnapshot>('/api/pair/presence', {
    method: 'PUT',
    headers: { authorization: `Bearer ${session.token}` },
    body: JSON.stringify(patch),
  })
}

export async function leavePair(session: PairSession) {
  if (session.sync === 'local-demo') localLeave(session.token)
  else if (await apiAvailable()) {
    await apiJson('/api/pair/leave', {
      method: 'POST',
      headers: { authorization: `Bearer ${session.token}` },
      body: '{}',
    }).catch(() => undefined)
  }
  saveSession(null)
}

export function pairErrorMessage(error: unknown): string {
  const code = error instanceof Error ? error.message : ''
  if (code === 'not_found') return 'Комната с таким кодом не найдена'
  if (code === 'full') return 'В комнате уже двое'
  if (code === 'unauthorized') return 'Сессия пары устарела — создайте или войдите снова'
  if (code === 'offline') return 'Сервер пары недоступен — укажите URL API или используйте демо'
  return 'Не получилось — попробуйте ещё раз'
}
