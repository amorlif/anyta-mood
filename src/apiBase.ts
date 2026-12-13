import { Capacitor } from '@capacitor/core'

const STORAGE_KEY = 'nastroenie-dnya:api-base:v1'
const PUBLISHED_API = 'https://anyta-mood.apps.grok.bot'

export function loadApiBase(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored != null) return stored.trim().replace(/\/$/, '')
  } catch {
    /* ignore */
  }
  const fromEnv = (import.meta.env.VITE_API_BASE as string | undefined)?.trim() ?? ''
  if (fromEnv) return fromEnv.replace(/\/$/, '')
  // APK has no same-origin API — default to the published server.
  if (Capacitor.isNativePlatform()) return PUBLISHED_API
  return ''
}

export function saveApiBase(value: string) {
  localStorage.setItem(STORAGE_KEY, value.trim().replace(/\/$/, ''))
}

export function apiUrl(path: string): string {
  const base = loadApiBase()
  if (!base) return path
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}
