import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { GlanceCard } from './components/GlanceCard'
import { InstallPrompt } from './components/InstallPrompt'
import { PairPanel } from './components/PairPanel'
import {
  MOODS,
  formatRuDate,
  getMood,
  pickSuggestion,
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
  const [activity, setActivity] = useState('')
  const [savedFlash, setSavedFlash] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [pairBusy, setPairBusy] = useState(false)
  const [session, setSession] = useState<PairSession | null>(() => loadSession())
  const [presence, setPresence] = useState<PresenceSnapshot | null>(null)

  const suggestion = moodId ? pickSuggestion(moodId, dateKey) : null
  const activeMood = moodId ? getMood(moodId) : null
  const past = entries.filter((entry) => entry.date !== dateKey)

  const hydratedPair = useRef(false)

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
    const timer = window.setInterval(() => void refresh(), 8000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [session])

  async function syncPresence(nextMood: MoodId | null, nextActivity: string, nextNote: string) {
    if (!session) return
    try {
      const next = await pushPresence(session, {
        moodId: nextMood,
        activity: nextActivity,
        note: nextNote,
      })
      setPresence(next)
    } catch {
      /* local history still saves */
    }
  }

  function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!moodId || !suggestion) return

    const entry: DayEntry = {
      date: dateKey,
      moodId,
      note: note.trim().slice(0, 140),
      suggestion,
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
      setPresence(
        moodId
          ? await pushPresence(result.session, { moodId, activity, note })
          : result.presence,
      )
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
        const next = await pushPresence(result.session, {
          moodId,
          activity,
          note,
        })
        setPresence(next)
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
        style={{ '--mood-accent': activeMood?.accent ?? '#7ec8b8' } as CSSProperties}
      >
        <div className="atmosphere" aria-hidden="true">
          <span className="blob blob-a" />
          <span className="blob blob-b" />
          <span className="grain" />
        </div>
        <main className="shell">
          <GlanceCard
            compact
            meName={presence?.me.name || session?.name || 'Я'}
            meMoodId={moodId}
            meActivity={activity || presence?.me.activity || ''}
            partner={presence?.partner ?? null}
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
          '--mood-accent': activeMood?.accent ?? '#7ec8b8',
        } as CSSProperties
      }
    >
      <div className="atmosphere" aria-hidden="true">
        <span className="blob blob-a" />
        <span className="blob blob-b" />
        <span className="blob blob-c" />
        <span className="grain" />
      </div>

      <main className="shell">
        <header className="hero">
          <p className="eyebrow">{formatRuDate(dateKey)}</p>
          <h1 className="brand">Настроение дня</h1>
          <p className="lede">
            Одно эмодзи на сегодня, короткая заметка и мягкая подсказка — можно делиться с парой.
          </p>
        </header>

        {(session || presence) && (
          <GlanceCard
            meName={presence?.me.name || session?.name || 'Я'}
            meMoodId={moodId}
            meActivity={activity || presence?.me.activity || ''}
            partner={presence?.partner ?? null}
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
                    setMoodId(mood.id)
                    if (session) void syncPresence(mood.id, activity, note)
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
            <span>Чем занят(а)</span>
            <input
              value={activity}
              onChange={(event) => setActivity(event.target.value.slice(0, 80))}
              onBlur={() => {
                if (session) void syncPresence(moodId, activity, note)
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
              placeholder="Пара слов о дне…"
              rows={2}
              maxLength={140}
            />
          </label>

          {suggestion && (
            <aside className="suggestion" key={`${moodId}-${suggestion.kind}`}>
              <p className="suggestion-kind">{suggestion.kindLabel}</p>
              <p className="suggestion-text">{suggestion.text}</p>
            </aside>
          )}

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

        <InstallPrompt />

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
                      <p className="history-tip">
                        <span>{entry.suggestion.kindLabel}:</span> {entry.suggestion.text}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <p className="install-hint">
          Виджет-режим: добавьте на главный экран или откройте{' '}
          <a href="/?view=glance">/?view=glance</a>. Настоящий системный виджет Android — через
          Capacitor позже (README).
        </p>
      </main>
    </div>
  )
}

export default App
