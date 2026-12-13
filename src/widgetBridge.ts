import { Capacitor, registerPlugin } from '@capacitor/core'
import { getMood, type MoodId } from './moods'
import type { PresencePerson } from './pairTypes'

export interface MoodWidgetPayload {
  meName: string
  meEmoji: string
  meMood: string
  meActivity: string
  partnerName: string
  partnerEmoji: string
  partnerMood: string
  partnerActivity: string
  paired: boolean
  updatedAt: string
}

interface MoodWidgetPlugin {
  update(options: MoodWidgetPayload): Promise<void>
}

const MoodWidget = registerPlugin<MoodWidgetPlugin>('MoodWidget')

export async function pushWidgetState(input: {
  meName: string
  meMoodId: MoodId | null
  meActivity: string
  partner: PresencePerson | null
}): Promise<void> {
  if (!Capacitor.isNativePlatform()) return

  const me = input.meMoodId ? getMood(input.meMoodId) : null
  const partnerMood = input.partner?.moodId ? getMood(input.partner.moodId) : null

  const payload: MoodWidgetPayload = {
    meName: input.meName || 'Я',
    meEmoji: me?.emoji ?? '·',
    meMood: me?.label ?? 'пока тихо',
    meActivity: input.meActivity.trim() || 'чем занят(а) — не указано',
    partnerName: input.partner?.name || 'Пара',
    partnerEmoji: partnerMood?.emoji ?? '·',
    partnerMood: partnerMood?.label ?? 'ожидаем',
    partnerActivity: input.partner?.activity?.trim() || 'ещё не в комнате',
    paired: Boolean(input.partner),
    updatedAt: new Date().toISOString(),
  }

  try {
    await MoodWidget.update(payload)
  } catch (error) {
    console.warn('MoodWidget.update failed', error)
  }
}
