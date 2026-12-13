import type { MoodId } from './moods'

export interface PresencePerson {
  id: string
  name: string
  moodId: MoodId | null
  activity: string
  note: string
  updatedAt: string
}

export interface PresenceSnapshot {
  code: string
  sync: 'server' | 'local-demo'
  me: PresencePerson
  partner: PresencePerson | null
}

export interface PairSession {
  code: string
  memberId: string
  token: string
  name: string
  sync: 'server' | 'local-demo'
}
