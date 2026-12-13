import { Capacitor, registerPlugin } from '@capacitor/core'
import { loadApiBase } from './apiBase'
import { formatBusySubtitle } from './busy'
import { getMood, type MoodId } from './moods'
import type { PresencePerson } from './pairTypes'

export interface MoodWidgetPayload {
  meName: string
  meEmoji: string
  meMood: string
  meMoodId: string
  meActivity: string
  meNote: string
  partnerName: string
  partnerEmoji: string
  partnerMood: string
  partnerMoodId: string
  partnerActivity: string
  paired: boolean
  roomCode: string
  apiBase: string
  token: string
  updatedAt: string
}

interface MoodWidgetPlugin {
  update(options: MoodWidgetPayload): Promise<void>
  getState(): Promise<{
    meMoodId: string
    meActivity: string
    meName: string
    partnerMoodId: string
    partnerName: string
    updatedAt: string
  }>
}

const MoodWidget = registerPlugin<MoodWidgetPlugin>('MoodWidget')

export async function pushWidgetState(input: {
  meName: string
  meMoodId: MoodId | null
  meActivity: string
  meNote?: string
  partner: PresencePerson | null
  token?: string
  paired?: boolean
}): Promise<void> {
  if (!Capacitor.isNativePlatform()) return

  const me = input.meMoodId ? getMood(input.meMoodId) : null
  const partnerMood = input.partner?.moodId ? getMood(input.partner.moodId) : null
  const paired = input.paired ?? Boolean(input.partner)

  const payload: MoodWidgetPayload = {
    meName: input.meName || 'Я',
    meEmoji: me?.emoji ?? '·',
    meMood: me?.label ?? 'тыкни ↓',
    meMoodId: input.meMoodId ?? '',
    meActivity: formatBusySubtitle(input.meActivity) || input.meActivity.trim() || '',
    meNote: (input.meNote ?? '').trim(),
    partnerName: input.partner?.name || 'Пара',
    partnerEmoji: partnerMood?.emoji ?? (paired ? '♡' : '·'),
    partnerMood: partnerMood?.label ?? 'пока тихо',
    partnerMoodId: input.partner?.moodId ?? '',
    partnerActivity: formatBusySubtitle(input.partner?.activity ?? '') || '',
    paired,
    roomCode: '',
    apiBase: loadApiBase(),
    token: input.token ?? '',
    updatedAt: new Date().toISOString(),
  }

  try {
    await MoodWidget.update(payload)
  } catch (error) {
    console.warn('MoodWidget.update failed', error)
  }
}

export async function pullWidgetState(): Promise<{
  moodId: MoodId | null
  activity: string
} | null> {
  if (!Capacitor.isNativePlatform()) return null
  try {
    const state = await MoodWidget.getState()
    const moodId = state.meMoodId ? (state.meMoodId as MoodId) : null
    return {
      moodId,
      activity: state.meActivity?.trim() || '',
    }
  } catch {
    return null
  }
}

/** @deprecated prefer pullWidgetState */
export async function pullWidgetMood(): Promise<MoodId | null> {
  const state = await pullWidgetState()
  return state?.moodId ?? null
}
