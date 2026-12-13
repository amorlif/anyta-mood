import type { DayEntry } from './moods'

const STORAGE_KEY = 'nastroenie-dnya:entries:v1'

export function loadEntries(): DayEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as DayEntry[]
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((entry) => entry && typeof entry.date === 'string' && entry.moodId)
      .sort((a, b) => b.date.localeCompare(a.date))
  } catch {
    return []
  }
}

export function saveEntry(entry: DayEntry): DayEntry[] {
  const current = loadEntries().filter((item) => item.date !== entry.date)
  const next = [entry, ...current].sort((a, b) => b.date.localeCompare(a.date))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  return next
}

export function getEntryForDate(date: string): DayEntry | undefined {
  return loadEntries().find((entry) => entry.date === date)
}
