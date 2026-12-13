import { Capacitor } from '@capacitor/core'
import { apiUrl, loadApiBase } from './apiBase'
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
const FETCH_MS = 3500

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

function canUseRemoteApi(): boolean {
  const base = loadApiBase()
  if (base) return true
  // Relative /api/* only works in the browser against the same origin.
  // On Capacitor APK there is no pair server unless the user set a URL.
  return !Capacitor.isNativePlatform()
}

async function fetchWithTimeout(input: string, init: RequestInit = {}, ms = FETCH_MS): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(input, { ...init, signal: controller.signal, cache: 'no-store' })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('timeout')
    }
    throw error
  } finally {
    window.clearTimeout(timer)
  }
}

async function apiAvailable(): Promise<boolean> {
  if (!canUseRemoteApi()) return false
  try {
    const res = await fetchWithTimeout(apiUrl('/api/health'), {}, 2500)
    return res.ok
  } catch {
    return false
  }
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetchWithTimeout(apiUrl(path), {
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
    try {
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
      const presence = await apiJson<PresenceSnapshot>('/api/pair/presence', {
        headers: { authorization: `Bearer ${session.token}` },
      })
      return { session, presence }
    } catch (error) {
      // Fall through to local demo so the UI never soft-locks.
      if (error instanceof Error && (error.message === 'timeout' || error.message.startsWith('http_'))) {
        /* use local */
      } else if (!(error instanceof Error && ['not_found', 'full', 'unauthorized'].includes(error.message))) {
        /* use local */
      } else {
        throw error
      }
    }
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
    try {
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
      const presence = await apiJson<PresenceSnapshot>('/api/pair/presence', {
        headers: { authorization: `Bearer ${session.token}` },
      })
      return { session, presence }
    } catch (error) {
      if (error instanceof Error && (error.message === 'not_found' || error.message === 'full')) {
        throw error
      }
      // Bad/offline server: try local room with same code (demo only).
    }
  }

  const local = localJoin(code, name)
  saveSession(local.session)
  return local
}

export async function fetchPresence(session: PairSession): Promise<PresenceSnapshot> {
  if (session.sync === 'local-demo') return localPresence(session.token)
  try {
    return await apiJson<PresenceSnapshot>('/api/pair/presence', {
      headers: { authorization: `Bearer ${session.token}` },
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'unauthorized') throw error
    throw new Error('offline')
  }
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
  else {
    try {
      await apiJson('/api/pair/leave', {
        method: 'POST',
        headers: { authorization: `Bearer ${session.token}` },
        body: '{}',
      })
    } catch {
      /* session cleared locally anyway */
    }
  }
  saveSession(null)
}

export function pairErrorMessage(error: unknown): string {
  const code = error instanceof Error ? error.message : ''
  if (code === 'not_found') return 'Комната с таким кодом не найдена'
  if (code === 'full') return 'В комнате уже двое'
  if (code === 'unauthorized') return 'Сессия пары устарела — создайте или войдите снова'
  if (code === 'timeout') return 'Сервер не ответил — проверьте URL или оставьте пустым для демо'
  if (code === 'offline') return 'Сервер пары недоступен — укажите URL API или используйте демо'
  return 'Не получилось — попробуйте ещё раз'
}
