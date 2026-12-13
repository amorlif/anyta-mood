export type MoodId =
  | 'joy'
  | 'calm'
  | 'neutral'
  | 'sad'
  | 'tired'
  | 'anxious'
  | 'inspired'
  | 'irritated'

export type SuggestionKind = 'cook' | 'go' | 'rest'

export interface Mood {
  id: MoodId
  emoji: string
  label: string
  accent: string
}

export interface Suggestion {
  kind: SuggestionKind
  kindLabel: string
  text: string
}

export interface DayEntry {
  date: string
  moodId: MoodId
  note: string
  /** @deprecated kept optional for older localStorage rows; not shown in UI */
  suggestion?: Suggestion
  savedAt: string
}

export const MOODS: Mood[] = [
  { id: 'joy', emoji: '😊', label: 'Радость', accent: '#c9b29a' },
  { id: 'calm', emoji: '😌', label: 'Спокойствие', accent: '#8a9aa6' },
  { id: 'inspired', emoji: '✨', label: 'Воодушевление', accent: '#b7c0c8' },
  { id: 'neutral', emoji: '😐', label: 'Нейтрально', accent: '#8e8790' },
  { id: 'tired', emoji: '😴', label: 'Усталость', accent: '#6f7a88' },
  { id: 'sad', emoji: '😔', label: 'Грусть', accent: '#6a5f6e' },
  { id: 'anxious', emoji: '😰', label: 'Тревога', accent: '#9a6b72' },
  { id: 'irritated', emoji: '😤', label: 'Раздражение', accent: '#8a4a54' },
]

const SUGGESTIONS: Record<MoodId, Suggestion[]> = {
  joy: [
    { kind: 'cook', kindLabel: 'Готовить', text: 'Соберите яркий салат или лёгкий десерт — пусть вкус продолжит хорошее настроение.' },
    { kind: 'go', kindLabel: 'Куда выйти', text: 'Короткий променад без цели: кафе с витриной или любимый угол парка.' },
    { kind: 'rest', kindLabel: 'Отдых', text: 'Плейлист, который поднимает, и 20 минут без экрана — просто побыть в моменте.' },
  ],
  calm: [
    { kind: 'cook', kindLabel: 'Готовить', text: 'Медленный суп или чай с мёдом. Ритм готовки может стать частью спокойствия.' },
    { kind: 'go', kindLabel: 'Куда выйти', text: 'Тихая набережная, книжный или путь знакомыми улицами без спешки.' },
    { kind: 'rest', kindLabel: 'Отдых', text: 'Мягкий свет, окно и несколько страниц книги — ничего «полезного», только вы.' },
  ],
  inspired: [
    { kind: 'cook', kindLabel: 'Готовить', text: 'Попробуйте новый соус или форму: сегодня рука сама тянется к эксперименту.' },
    { kind: 'go', kindLabel: 'Куда выйти', text: 'Выставка, витрины, рынок — место, где глаза собирают идеи.' },
    { kind: 'rest', kindLabel: 'Отдых', text: 'Запишите три мысли в заметки, пока они тёплые. Потом — короткая прогулка.' },
  ],
  neutral: [
    { kind: 'cook', kindLabel: 'Готовить', text: 'Простое и тёплое: овсянка, тосты, любимый бульон — без лишних решений.' },
    { kind: 'go', kindLabel: 'Куда выйти', text: 'Небольшой круг вокруг дома. Смена воздуха часто чуть сдвигает день.' },
    { kind: 'rest', kindLabel: 'Отдых', text: 'Короткий душ или растяжка у стены — мягкий сброс «середины» дня.' },
  ],
  tired: [
    { kind: 'cook', kindLabel: 'Готовить', text: 'Минимум усилий: яйца, йогурт с фруктом или разогреть то, что уже есть.' },
    { kind: 'go', kindLabel: 'Куда выйти', text: 'Если нужно выйти — до ближайшего магазина и обратно. Без длинных маршрутов.' },
    { kind: 'rest', kindLabel: 'Отдых', text: 'Лёгкий плед, тишина или белый шум. Разрешение ничего не «доделывать» сегодня.' },
  ],
  sad: [
    { kind: 'cook', kindLabel: 'Готовить', text: 'Что-то обволакивающее: каша, какао, паста. Еда как забота, не как задача.' },
    { kind: 'go', kindLabel: 'Куда выйти', text: 'Короткий выход к свету — балкон, двор, окно магазина. Можно и вдвоём молча.' },
    { kind: 'rest', kindLabel: 'Отдых', text: 'Тёплый душ и музыка, которая не требует улыбки. День можно прожить тихо.' },
  ],
  anxious: [
    { kind: 'cook', kindLabel: 'Готовить', text: 'Один понятный рецепт из 3–4 шагов. Руки заняты — мысли чуть реже кружатся.' },
    { kind: 'go', kindLabel: 'Куда выйти', text: 'Знакомое место без толпы: сквер, тихий двор, привычная лавка.' },
    { kind: 'rest', kindLabel: 'Отдых', text: 'Дыхание на 4 счёта и взгляд на одну точку в комнате. Потом — вода и пауза.' },
  ],
  irritated: [
    { kind: 'cook', kindLabel: 'Готовить', text: 'Острый или яркий вкус по желанию — или наоборот нейтральный бульон. Вы выбираете.' },
    { kind: 'go', kindLabel: 'Куда выйти', text: 'Быстрый выход «разрядиться»: темп шага чуть выше обычного, наушники по настроению.' },
    { kind: 'rest', kindLabel: 'Отдых', text: 'Отложите диалоги на час. Короткий сброс: холодная вода на запястья и тишина.' },
  ],
}

export function getMood(id: MoodId): Mood {
  return MOODS.find((mood) => mood.id === id) ?? MOODS[0]
}

export function pickSuggestion(moodId: MoodId, dateKey: string): Suggestion {
  const list = SUGGESTIONS[moodId]
  const daySeed = [...dateKey].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  const moodSeed = [...moodId].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  return list[(daySeed + moodSeed) % list.length]
}

export function todayKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatRuDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  }).format(date)
}
