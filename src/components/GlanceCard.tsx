import { getMood } from '../moods'
import type { PresencePerson } from '../pairTypes'

interface GlanceCardProps {
  meName: string
  meMoodId: string | null
  meActivity: string
  partner: PresencePerson | null
  compact?: boolean
}

function PersonGlance({
  label,
  moodId,
  activity,
}: {
  label: string
  moodId: string | null
  activity: string
}) {
  const mood = moodId ? getMood(moodId as never) : null
  return (
    <div className="glance-person">
      <p className="glance-name">{label}</p>
      <p className="glance-emoji" aria-hidden="true">
        {mood?.emoji ?? '·'}
      </p>
      <p className="glance-mood">{mood?.label ?? 'пока тихо'}</p>
      <p className="glance-activity">{activity.trim() || 'чем занят(а) — не указано'}</p>
    </div>
  )
}

export function GlanceCard({
  meName,
  meMoodId,
  meActivity,
  partner,
  compact = false,
}: GlanceCardProps) {
  return (
    <section className={`glance-card${compact ? ' is-compact' : ''}`} aria-label="Виджет настроения">
      <div className="glance-head">
        <h2>Сегодня вместе</h2>
        <p>Короткий взгляд на настроение и «чем занят(а)»</p>
      </div>
      <div className="glance-grid">
        <PersonGlance label={meName || 'Я'} moodId={meMoodId} activity={meActivity} />
        <PersonGlance
          label={partner?.name || 'Пара'}
          moodId={partner?.moodId ?? null}
          activity={partner?.activity ?? ''}
        />
      </div>
    </section>
  )
}
