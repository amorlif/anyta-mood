import { getMood, type MoodId } from '../moods'
import type { PresencePerson } from '../pairTypes'

interface GlanceCardProps {
  meName: string
  meMoodId: string | null
  meActivity: string
  partner: PresencePerson | null
  waiting?: boolean
  roomCode?: string
  compact?: boolean
}

function relativeRu(iso: string | undefined): string {
  if (!iso) return ''
  const ts = Date.parse(iso)
  if (Number.isNaN(ts)) return ''
  const diff = Math.max(0, Date.now() - ts)
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'только что'
  if (mins < 60) return `${mins} мин назад`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} ч назад`
  return 'давно'
}

function PersonGlance({
  label,
  moodId,
  activity,
  updatedAt,
  emptyHint,
}: {
  label: string
  moodId: string | null
  activity: string
  updatedAt?: string
  emptyHint: string
}) {
  const mood = moodId ? getMood(moodId as MoodId) : null
  const when = relativeRu(updatedAt)
  return (
    <div className={`glance-person${mood ? ' has-mood' : ''}`}>
      <p className="glance-name">{label}</p>
      <p className="glance-emoji" aria-hidden="true">
        {mood?.emoji ?? '♡'}
      </p>
      <p className="glance-mood">{mood?.label ?? emptyHint}</p>
      <p className="glance-activity">
        {activity.trim() || (mood ? 'чем занят(а) — не указано' : '—')}
      </p>
      {when && <p className="glance-when">{when}</p>}
    </div>
  )
}

export function GlanceCard({
  meName,
  meMoodId,
  meActivity,
  partner,
  waiting = false,
  roomCode,
  compact = false,
}: GlanceCardProps) {
  return (
    <section
      className={`glance-card${compact ? ' is-compact' : ''}`}
      aria-label="Настроение пары"
    >
      <div className="glance-head">
        <h2>Сегодня вместе</h2>
        <p>
          {partner
            ? `${partner.name} и вы — настроение видно обоим`
            : waiting
              ? roomCode
                ? `Код ${roomCode} — ждём вторую половинку`
                : 'Ждём, пока войдёт вторая половинка'
              : 'Короткий взгляд на настроение и «чем занят(а)»'}
        </p>
      </div>
      <div className="glance-grid">
        <PersonGlance
          label={meName || 'Я'}
          moodId={meMoodId}
          activity={meActivity}
          emptyHint="выбери настроение"
        />
        <div className="glance-heart" aria-hidden="true">
          ♡
        </div>
        <PersonGlance
          label={partner?.name || 'Пара'}
          moodId={partner?.moodId ?? null}
          activity={partner?.activity ?? ''}
          updatedAt={partner?.updatedAt}
          emptyHint={partner ? 'пока тихо' : 'ещё не в комнате'}
        />
      </div>
    </section>
  )
}
