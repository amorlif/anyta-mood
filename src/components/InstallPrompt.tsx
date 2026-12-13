import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [hidden, setHidden] = useState(() => localStorage.getItem('nastroenie-dnya:hide-install') === '1')
  const [standalone, setStandalone] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)')
    const sync = () => setStandalone(media.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)
    sync()
    media.addEventListener?.('change', sync)

    const onPrompt = (event: Event) => {
      event.preventDefault()
      setDeferred(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => {
      media.removeEventListener?.('change', sync)
      window.removeEventListener('beforeinstallprompt', onPrompt)
    }
  }, [])

  if (hidden || standalone) return null

  return (
    <aside className="install-card" aria-label="Установка на домашний экран">
      <div>
        <p className="install-title">Виджет на домашний экран</p>
        <p className="install-text">
          Добавьте PWA: иконка откроет взгляд «сегодня вместе» — настроение и «чем занят(а)» сразу.
          Настоящий Android-виджет через Capacitor/TWA — позже (см. README).
        </p>
      </div>
      <div className="install-actions">
        {deferred ? (
          <button
            type="button"
            className="save soft"
            onClick={() => {
              void deferred.prompt()
            }}
          >
            Установить
          </button>
        ) : (
          <p className="install-manual">Chrome ⋮ → «Добавить на главный экран»</p>
        )}
        <button
          type="button"
          className="ghost"
          onClick={() => {
            localStorage.setItem('nastroenie-dnya:hide-install', '1')
            setHidden(true)
          }}
        >
          Скрыть
        </button>
      </div>
    </aside>
  )
}
