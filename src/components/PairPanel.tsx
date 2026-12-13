import { useState, type FormEvent } from 'react'
import { loadApiBase, saveApiBase } from '../apiBase'
import { pairErrorMessage } from '../pairApi'
import type { PairSession, PresenceSnapshot } from '../pairTypes'

interface PairPanelProps {
  session: PairSession | null
  presence: PresenceSnapshot | null
  busy: boolean
  onCreate: (name: string) => Promise<void>
  onJoin: (code: string, name: string) => Promise<void>
  onLeave: () => Promise<void>
}

export function PairPanel({
  session,
  presence,
  busy,
  onCreate,
  onJoin,
  onLeave,
}: PairPanelProps) {
  const [name, setName] = useState(session?.name || 'Роман')
  const [code, setCode] = useState('')
  const [apiBase, setApiBase] = useState(() => loadApiBase())
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'create' | 'join'>('create')

  function persistApiBase() {
    saveApiBase(apiBase)
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setError('')
    persistApiBase()
    try {
      await onCreate(name)
    } catch (err) {
      setError(pairErrorMessage(err))
    }
  }

  async function handleJoin(event: FormEvent) {
    event.preventDefault()
    setError('')
    persistApiBase()
    try {
      await onJoin(code, name)
    } catch (err) {
      setError(pairErrorMessage(err))
    }
  }

  if (session) {
    return (
      <section className="pair-panel" aria-labelledby="pair-title">
        <div className="pair-head">
          <h2 id="pair-title">Пара</h2>
          <p className="pair-meta">
            Код <strong>{session.code}</strong>
            <span className="pair-dot">·</span>
            {session.sync === 'server' ? 'общий сервер' : 'локальное демо'}
          </p>
        </div>
        <p className="pair-copy">
          {!presence
            ? 'Комната создана, подтягиваем статус…'
            : presence.partner
              ? `${presence.partner.name} в комнате: сверху — настроение пары, у партнёра — ваше. Виджет на экране тоже.`
              : 'Отправьте код второй половинке. Когда войдёт — сверху появится настроение пары, а у партнёра — ваше.'}
        </p>
        <button type="button" className="ghost" disabled={busy} onClick={() => void onLeave()}>
          Выйти из комнаты
        </button>
      </section>
    )
  }

  return (
    <section className="pair-panel" aria-labelledby="pair-title">
      <div className="pair-head">
        <h2 id="pair-title">Пара</h2>
        <p className="pair-meta">Простая комната на двоих — без ленты и аккаунтов</p>
      </div>

      <div className="pair-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'create'}
          className={mode === 'create' ? 'is-active' : ''}
          onClick={() => setMode('create')}
        >
          Создать
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'join'}
          className={mode === 'join' ? 'is-active' : ''}
          onClick={() => setMode('join')}
        >
          Войти по коду
        </button>
      </div>

      <label className="note-field">
        <span>Как вас зовут</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, 32))}
          maxLength={32}
          placeholder="Роман"
        />
      </label>

      <label className="note-field">
        <span>URL сервера пары (для APK; в вебе можно пусто)</span>
        <input
          value={apiBase}
          onChange={(event) => setApiBase(event.target.value.trim())}
          onBlur={persistApiBase}
          placeholder="https://anyta-mood.apps.grok.bot"
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </label>

      {mode === 'create' ? (
        <form className="pair-form" onSubmit={(event) => void handleCreate(event)}>
          <button type="submit" className="save soft" disabled={busy || !name.trim()}>
            Создать комнату
          </button>
        </form>
      ) : (
        <form className="pair-form" onSubmit={(event) => void handleJoin(event)}>
          <label className="note-field">
            <span>Код комнаты</span>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase().slice(0, 6))}
              maxLength={6}
              placeholder="AB12CD"
              autoCapitalize="characters"
            />
          </label>
          <button type="submit" className="save soft" disabled={busy || code.trim().length < 6}>
            Присоединиться
          </button>
        </form>
      )}

      {error && <p className="pair-error">{error}</p>}
      <p className="pair-hint">
        Для телефона укажите URL общего сервера — тогда оба видите настроение друг друга и на виджете.
        Без URL будет только локальное демо на этом устройстве.
      </p>
    </section>
  )
}
