# anyta\<3

Телефонное приложение на русском (Vite + React + Capacitor): эмодзи-настроение на сегодня, «чем занят(а)», заметка, история и **комната для пары**. Android APK с настоящим home-screen **App Widget**.

Package id: `com.anyta.mood`. Display name: **anyta\<3**.

## Web

```bash
npm install
npm run dev          # UI :5173 + API :8787
npm run build && npm start   # production :8787
```

## Android APK

Требуется JDK 17+, Android SDK, Node ≥24 (для Capacitor CLI 9).

```bash
export ANDROID_HOME=/opt/android-sdk   # или ваш SDK
export ANDROID_SDK_ROOT=$ANDROID_HOME
echo "sdk.dir=$ANDROID_HOME" > android/local.properties

npm run android:apk
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

### Установка на телефон

1. Скопируйте debug APK на устройство.
2. Android → **Настройки → Безопасность** (или «Спец. возможности / Установка неизвестных приложений») → разрешите установку из источника (Файлы / Chrome / Telegram).
3. Откройте APK → **Установить**.
4. Долгое нажатие на рабочий стол → **Виджеты** → **anyta\<3** → добавьте виджет (настроение + пара).

Debug APK подписан debug-ключом — для личного использования ок; для Play Store нужен release-ключ.

### Пара в APK

В блоке «Пара» укажите **URL сервера** (опубликованное приложение с API), создайте/войдите по коду. Без сервера работает локальное демо на устройстве; виджет всё равно показывает ваше настроение.

## Пара (API)

- `POST /api/pair/create` `{ name }`
- `POST /api/pair/join` `{ code, name }`
- `GET|PUT /api/pair/presence` (+ Bearer token)
- `POST /api/pair/leave`

## Что осталось

- Push при смене настроения пары
- Signed release APK / Play listing
