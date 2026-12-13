export type BusyId = 'work' | 'study' | 'walk' | 'rest'

export interface BusyOption {
  id: BusyId
  emoji: string
  /** Short chip label (gender-neutral where needed). */
  label: string
  /** Full subtitle shown under mood, always with emoji. */
  display: string
}

/** Fast-pick занятость options (widget + app). */
export const BUSY_OPTIONS: BusyOption[] = [
  { id: 'work', emoji: '💼', label: 'Занят/а', display: '💼 Занят/а' },
  { id: 'study', emoji: '📚', label: 'учёба', display: '📚 учёба' },
  { id: 'walk', emoji: '🚶', label: 'прогулка', display: '🚶 прогулка' },
  { id: 'rest', emoji: '💤', label: 'отдых', display: '💤 отдых' },
]

export function getBusy(id: BusyId | string | null | undefined): BusyOption | null {
  if (!id) return null
  return BUSY_OPTIONS.find((item) => item.id === id) ?? null
}

/** Match stored activity text back to a quick-pick option. */
export function matchBusy(activity: string): BusyOption | null {
  const raw = activity.trim()
  if (!raw) return null
  const lower = raw.toLowerCase()
  for (const option of BUSY_OPTIONS) {
    if (raw === option.display || raw === option.label || raw === option.emoji) return option
    if (lower === option.label.toLowerCase()) return option
    if (lower === option.display.toLowerCase()) return option
  }
  // Legacy gendered / plain busy
  if (/^💼?\s*занят/i.test(raw)) return BUSY_OPTIONS[0]
  return null
}

/** Subtitle under mood: prefer quick-pick display, else prefix custom text with 💼. */
export function formatBusySubtitle(activity: string): string {
  const raw = activity.trim()
  if (!raw) return ''
  const matched = matchBusy(raw)
  if (matched) return matched.display
  if (/^\p{Extended_Pictographic}/u.test(raw)) return raw
  return `💼 ${raw}`
}

/** Next busy option for tap-to-cycle (ends with clear). */
export function nextBusyDisplay(activity: string): string {
  const current = matchBusy(activity)
  if (!current) return BUSY_OPTIONS[0].display
  const idx = BUSY_OPTIONS.findIndex((item) => item.id === current.id)
  if (idx < 0 || idx >= BUSY_OPTIONS.length - 1) return ''
  return BUSY_OPTIONS[idx + 1].display
}
