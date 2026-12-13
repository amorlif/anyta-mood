const STORAGE_KEY = 'nastroenie-dnya:api-base:v1'

export function loadApiBase(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored != null) return stored.trim().replace(/\/$/, '')
  } catch {
    /* ignore */
  }
  const fromEnv = (import.meta.env.VITE_API_BASE as string | undefined)?.trim() ?? ''
  return fromEnv.replace(/\/$/, '')
}

export function saveApiBase(value: string) {
  localStorage.setItem(STORAGE_KEY, value.trim().replace(/\/$/, ''))
}

export function apiUrl(path: string): string {
  const base = loadApiBase()
  if (!base) return path
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}
