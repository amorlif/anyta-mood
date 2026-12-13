# Настроение дня

Телефонный PWA на русском: эмодзи-настроение на сегодня, «чем занят(а)», короткая заметка, мягкая подсказка (готовить / куда выйти / отдых), история дней и **комната для пары**.

Стек: Vite + React + TypeScript, лёгкий Node API, Postgres (на Cursor Apps) / PGlite локально.

## Запуск

```bash
npm install
npm run dev
```

Откроется Vite на **5173** (UI) и API на **8787**; Vite проксирует `/api` → API.

Production:

```bash
npm run build
npm start
```

`npm start` слушает **8787** и отдаёт `dist` + API. Для быстрой проверки только фронта: `npm run preview` (порт **4173**) — при поднятом `npm run dev:api` проксирует пару.

## Пара (Roman + …)

1. Один создаёт комнату (имя, напр. «Роман») → получает код из 6 символов.
2. Второй входит по коду со своим именем.
3. Каждый видит настроение и «чем занят(а)» другого (карточка «Сегодня вместе»).
4. Обновление: при выборе настроения / blur статуса / «Сохранить день» + опрос раз в ~8 с.

**Синхронизация**

- Если доступен `/api/health` → Postgres (`DATABASE_URL` после publish с `cursor-app.json`) или локальный PGlite (`.pglite/`).
- Если API нет → **локальное демо** в `localStorage` (удобно проверить UI на одном устройстве в двух вкладках).

**API**

- `POST /api/pair/create` `{ name }`
- `POST /api/pair/join` `{ code, name }`
- `GET /api/pair/presence` `Authorization: Bearer <token>`
- `PUT /api/pair/presence` `{ moodId, activity, note }`
- `POST /api/pair/leave`

Без тяжёлой соцсети и без своего логина: секрет — код комнаты + токен участника на устройстве.

## «Виджет» на Android

Сейчас это **PWA + взгляд с домашнего экрана**, не системный App Widget:

1. Chrome → «Добавить на главный экран» / «Установить» (нужен HTTPS или localhost).
2. `start_url` и ярлык ведут на `/?view=glance` — компактная карточка настроений пары.
3. В приложении есть install-prompt и карточка «Сегодня вместе».

**Настоящий Android-виджет** (обновление на лаунчере без открытия приложения) — следующий шаг через **Capacitor** + плагин виджета или Trusted Web Activity; в этом релизе Capacitor не подключён. Пока приоритет — glanceable home experience в Chrome.

## Что осталось на потом

- Настоящий home-screen widget (Capacitor / TWA)
- Пуш при смене настроения пары
- Более жёсткий rate-limit на join по коду
