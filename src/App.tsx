import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { GlanceCard } from './components/GlanceCard'
import { PairPanel } from './components/PairPanel'
import {
  MOODS,
  formatRuDate,
  getMood,
  todayKey,
  type DayEntry,
  type MoodId,
} from './moods'
import {
  createPair,
  fetchPresence,
  joinPair,
  leavePair,
  loadSession,
  pushPresence,
  saveSession,
} from './pairApi'
import type { PairSession, PresenceSnapshot } from './pairTypes'
import { getEntryForDate, loadEntries, saveEntry } from './storage'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { pullWidgetMood, pushWidgetState } from './widgetBridge'
import './App.css'

function readGlanceFlag() {
  return new URLSearchParams(window.location.search).get('view') === 'glance'
}

function App() {
  const dateKey = todayKey()
  const glanceOnly = readGlanceFlag()
  const [entries, setEntries] = useState<DayEntry[]>(() => loadEntries())
  const today = useMemo(
    () => entries.find((entry) => entry.date === dateKey) ?? getEntryForDate(dateKey),
    [entries, dateKey],
  )

  const [moodId, setMoodId] = useState<MoodId | null>(() => getEntryForDate(todayKey())?.moodId ?? null)
  const [note, setNote] = useState(() => getEntryForDate(todayKey())?.note ?? '')
  const [activity, setActivity] = useState(() => getEntryForDate(todayKey())?.activity ?? '')
  const [savedFlash, setSavedFlash] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [pairBusy, setPairBusy] = useState(false)
  const [session, setSession] = useState<PairSession | null>(() => loadSession())
  const [presence, setPresence] = useState<PresenceSnapshot | null>(null)
  const [moodTaps, setMoodTaps] = useState(0)
  const [showEaster, setShowEaster] = useState(false)
  const moodTapTimer = useRef<number | null>(null)

  function handleMoodWordTap() {
    if (moodTapTimer.current) window.clearTimeout(moodTapTimer.current)
    const next = moodTaps + 1
    if (next >= 5) {
      setMoodTaps(0)
      setShowEaster(true)
      return
    }
    setMoodTaps(next)
    moodTapTimer.current = window.setTimeout(() => setMoodTaps(0), 2500)
  }

  const activeMood = moodId ? getMood(moodId) : null
  const past = entries.filter((entry) => entry.date !== dateKey)

  const hydratedPair = useRef(false)
  const sessionRef = useRef(session)
  const activityRef = useRef(activity)
  const noteRef = useRef(note)
  const moodRef = useRef(moodId)
  const syncTimer = useRef<number | null>(null)
  sessionRef.current = session
  activityRef.current = activity
  noteRef.current = note
  moodRef.current = moodId

  useEffect(() => {
    void pushWidgetState({
      meName: presence?.me.name || session?.name || 'Я',
      meMoodId: moodId,
      meActivity: activity || presence?.me.activity || '',
      meNote: note || presence?.me.note || '',
      partner: presence?.partner ?? null,
      paired: Boolean(session),
      roomCode: session?.code || presence?.code || '',
      token: session?.sync === 'server' ? session.token : '',
    })
  }, [moodId, activity, note, presence, session])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    const syncFromWidget = async () => {
      const fromWidget = await pullWidgetMood()
      if (!fromWidget) return
      const prev = moodRef.current
      setMoodId(fromWidget)
      const activeSession = sessionRef.current
      if (activeSession && fromWidget !== prev) {
        try {
          const next = await pushPresence(activeSession, {
            moodId: fromWidget,
            activity: activityRef.current,
            note: noteRef.current,
          })
          setPresence(next)
        } catch {
          /* keep local mood */
        }
      }
    }

    void syncFromWidget()
    const sub = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) void syncFromWidget()
    })
    return () => {
      void sub.then((handle) => handle.remove())
    }
  }, [])

  useEffect(() => {
    if (!session) {
      hydratedPair.current = false
      return
    }
    let cancelled = false
    const refresh = async () => {
      try {
        const next = await fetchPresence(session)
        if (cancelled) return
        setPresence(next)
        if (!hydratedPair.current) {
          hydratedPair.current = true
          if (next.me.activity) setActivity(next.me.activity)
          if (next.me.moodId) setMoodId(next.me.moodId)
          if (next.me.note) setNote(next.me.note)
        }
      } catch {
        /* keep last known presence */
      }
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 4000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [session])

  async function syncPresence(nextMood: MoodId | null, nextActivity: string, nextNote: string) {
    const active = sessionRef.current
    if (!active) return
    try {
      const next = await pushPresence(active, {
        moodId: nextMood,
        activity: nextActivity,
        note: nextNote,
      })
      setPresence(next)
    } catch {
      /* local history still saves */
    }
  }

  function queueSyncPresence(nextMood: MoodId | null, nextActivity: string, nextNote: string) {
    if (!sessionRef.current) return
    if (syncTimer.current) window.clearTimeout(syncTimer.current)
    syncTimer.current = window.setTimeout(() => {
      syncTimer.current = null
      void syncPresence(nextMood, nextActivity, nextNote)
    }, 160)
  }

  function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!moodId) return

    const entry: DayEntry = {
      date: dateKey,
      moodId,
      note: note.trim().slice(0, 140),
      activity: activity.trim().slice(0, 80),
      savedAt: new Date().toISOString(),
    }

    setEntries(saveEntry(entry))
    void syncPresence(moodId, activity, note)
    setSavedFlash(true)
    window.setTimeout(() => setSavedFlash(false), 1600)
  }

  async function handleCreate(name: string) {
    setPairBusy(true)
    try {
      const result = await createPair(name)
      setSession(result.session)
      setPresence(result.presence)
      if (moodId) {
        try {
          const next = await pushPresence(result.session, { moodId, activity, note })
          setPresence(next)
        } catch {
          /* room already created — mood sync can retry on poll */
        }
      }
    } finally {
      setPairBusy(false)
    }
  }

  async function handleJoin(code: string, name: string) {
    setPairBusy(true)
    try {
      const result = await joinPair(code, name)
      setSession(result.session)
      setPresence(result.presence)
      if (moodId) {
        try {
          const next = await pushPresence(result.session, {
            moodId,
            activity,
            note,
          })
          setPresence(next)
        } catch {
          /* joined — mood sync can retry */
        }
      }
    } finally {
      setPairBusy(false)
    }
  }

  async function handleLeave() {
    if (!session) return
    setPairBusy(true)
    try {
      await leavePair(session)
      setSession(null)
      setPresence(null)
      saveSession(null)
    } finally {
      setPairBusy(false)
    }
  }

  if (glanceOnly) {
    return (
      <div
        className="app glance-only"
        style={{ '--mood-accent': activeMood?.accent ?? '#8a4a54' } as CSSProperties}
      >
        <div className="atmosphere" aria-hidden="true">
          <span className="blob blob-a" />
          <span className="blob blob-b" />
          <span className="grain" />
          <span className="fog" />
        </div>
        <main className="shell">
          <GlanceCard
            compact
            meName={presence?.me.name || session?.name || 'Я'}
            meMoodId={moodId}
            meActivity={activity || presence?.me.activity || ''}
            partner={presence?.partner ?? null}
            waiting={Boolean(session) && !presence?.partner}
            roomCode={session?.code || presence?.code}
          />
          <a className="ghost open-full" href="/">
            Открыть полное приложение
          </a>
        </main>
      </div>
    )
  }

  return (
    <div
      className="app"
      style={
        {
          '--mood-accent': activeMood?.accent ?? '#8a4a54',
        } as CSSProperties
      }
    >
      <div className="atmosphere" aria-hidden="true">
        <span className="blob blob-a" />
        <span className="blob blob-b" />
        <span className="blob blob-c" />
        <span className="grain" />
        <span className="fog" />
      </div>

      <main className="shell">
        <header className="hero">
          <p className="eyebrow">{formatRuDate(dateKey)}</p>
          <h1 className="brand">
            <button
              type="button"
              className="brand-egg"
              onClick={handleMoodWordTap}
              aria-label="Настроение"
            >
              Настроение
            </button>{' '}
            дня
          </h1>
        </header>

        {(session || presence) && (
          <GlanceCard
            meName={presence?.me.name || session?.name || 'Я'}
            meMoodId={moodId}
            meActivity={activity || presence?.me.activity || ''}
            partner={presence?.partner ?? null}
            waiting={Boolean(session) && !presence?.partner}
            roomCode={session?.code || presence?.code}
          />
        )}

        <form className="today" onSubmit={handleSave}>
          <div className="mood-grid" role="listbox" aria-label="Настроение">
            {MOODS.map((mood) => {
              const selected = moodId === mood.id
              return (
                <button
                  key={mood.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`mood-chip${selected ? ' is-selected' : ''}`}
                  onClick={() => {
                    if (moodId === mood.id) return
                    setMoodId(mood.id)
                    if (session) queueSyncPresence(mood.id, activity, note)
                  }}
                >
                  <span className="mood-emoji" aria-hidden="true">
                    {mood.emoji}
                  </span>
                  <span className="mood-label">{mood.label}</span>
                </button>
              )
            })}
          </div>

          <label className="note-field">
            <span>Чем занят/а</span>
            <input
              value={activity}
              onChange={(event) => setActivity(event.target.value.slice(0, 80))}
              onBlur={() => {
                if (session) queueSyncPresence(moodId, activity, note)
              }}
              placeholder="на работе, готовлю, гуляю…"
              maxLength={80}
            />
          </label>

          <label className="note-field">
            <span>Заметка (необязательно)</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, 140))}
              onBlur={() => {
                if (session) queueSyncPresence(moodId, activity, note)
              }}
              placeholder="Пара слов о дне…"
              rows={2}
              maxLength={140}
            />
          </label>

          <div className="actions">
            <button type="submit" className="save" disabled={!moodId}>
              {today ? 'Обновить день' : 'Сохранить день'}
            </button>
            {savedFlash && <span className="flash">Сохранено</span>}
          </div>
        </form>

        <PairPanel
          session={session}
          presence={presence}
          busy={pairBusy}
          onCreate={handleCreate}
          onJoin={handleJoin}
          onLeave={handleLeave}
        />

        <section className="history" aria-labelledby="history-title">
          <div className="history-head">
            <h2 id="history-title">История</h2>
            <button
              type="button"
              className="ghost"
              onClick={() => setShowHistory((value) => !value)}
              aria-expanded={showHistory}
            >
              {showHistory ? 'Свернуть' : past.length ? `Показать (${past.length})` : 'Пока пусто'}
            </button>
          </div>

          {showHistory && (
            <ul className="history-list">
              {past.length === 0 && (
                <li className="history-empty">
                  Завтра здесь появится вчерашний день — дневник хранится на этом телефоне.
                </li>
              )}
              {past.map((entry) => {
                const mood = getMood(entry.moodId)
                return (
                  <li key={entry.date} className="history-item">
                    <div className="history-emoji" aria-hidden="true">
                      {mood.emoji}
                    </div>
                    <div className="history-body">
                      <p className="history-date">{formatRuDate(entry.date)}</p>
                      <p className="history-mood">{mood.label}</p>
                      {entry.note && <p className="history-note">{entry.note}</p>}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <p className="install-hint">
          Виджет: долгое нажатие на рабочий стол → Виджеты → <strong>{'anyta<3'}</strong>
        </p>
      </main>

      {showEaster && (
        <button
          type="button"
          className="easter-overlay"
          onClick={() => setShowEaster(false)}
          aria-label="Закрыть"
        >
          <img src="/easter/jarvis-meme.jpg" alt="" className="easter-image" />
        </button>
      )}
    </div>
  )
}

export default App
