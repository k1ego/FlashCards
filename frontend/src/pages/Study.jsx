import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { decksApi, studyApi } from '../api'

const RATINGS = [
  { key: 'again', label: 'Не помню', className: 'bg-red-500 hover:bg-red-600' },
  { key: 'hard', label: 'Трудно', className: 'bg-orange-500 hover:bg-orange-600' },
  { key: 'good', label: 'Хорошо', className: 'bg-emerald-500 hover:bg-emerald-600' },
  { key: 'easy', label: 'Легко', className: 'bg-sky-500 hover:bg-sky-600' },
]

function speak(text, lang) {
  if (!('speechSynthesis' in window)) return
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang || 'en-US'
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
}

export default function Study() {
  const { deckId } = useParams()
  const [deck, setDeck] = useState(null)
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)
  const [flipped, setFlipped] = useState(false)
  const [reviewedCount, setReviewedCount] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  async function load() {
    setLoading(true)
    const [deckRes, dueRes] = await Promise.all([decksApi.get(deckId), studyApi.due(deckId)])
    setDeck(deckRes.data)
    setQueue(dueRes.data)
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckId])

  async function handleRate(rating) {
    if (submitting) return
    setSubmitting(true)
    const [current, ...rest] = queue
    try {
      await studyApi.review(current.id, rating)
      setFlipped(false)
      setQueue(rest)
      setReviewedCount((c) => c + 1)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <p className="text-sm text-slate-400">Загрузка…</p>

  const current = queue[0]

  return (
    <div className="mx-auto max-w-md">
      <Link
        to={`/decks/${deckId}`}
        className="mb-4 inline-block text-sm text-indigo-600 hover:underline"
      >
        ← К колоде
      </Link>

      {!current ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-3xl">🎉</p>
          <h2 className="mt-2 text-lg font-semibold text-slate-900">На сегодня всё!</h2>
          <p className="mt-1 text-sm text-slate-500">
            {reviewedCount > 0
              ? `Повторено карточек: ${reviewedCount}`
              : 'Нет карточек, которые нужно повторить сейчас.'}
          </p>
          <Link
            to="/decks"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            К колодам
          </Link>
        </div>
      ) : (
        <>
          <p className="mb-3 text-center text-sm text-slate-400">
            Осталось карточек: {queue.length}
          </p>

          {!deck?.language && (
            <p className="mb-2 text-center text-xs text-slate-400">
              Чтобы слышать произношение слов,{' '}
              <Link to={`/decks/${deckId}`} className="text-indigo-600 hover:underline">
                укажите язык колоды
              </Link>
              .
            </p>
          )}

          <div
            className="flip-card h-64 cursor-pointer"
            onClick={() => setFlipped((f) => !f)}
          >
            <div key={current.id} className={`flip-card-inner h-full w-full ${flipped ? 'flipped' : ''}`}>
              <div className="flip-card-front relative flex h-full items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
                {deck?.language && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      speak(current.front_text, deck.language)
                    }}
                    title="Прослушать произношение"
                    className="absolute right-3 top-3 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
                  >
                    🔊
                  </button>
                )}
                <p className="text-lg font-medium text-slate-900">{current.front_text}</p>
              </div>
              <div className="flip-card-back flex h-full items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 p-6 text-center shadow-sm">
                <p className="text-lg font-medium text-slate-900">{current.back_text}</p>
              </div>
            </div>
          </div>

          {!flipped ? (
            <button
              onClick={() => setFlipped(true)}
              className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Показать ответ
            </button>
          ) : (
            <p className="mt-3 text-center text-xs text-slate-400">
              Оцените, насколько легко вспомнили
            </p>
          )}

          {flipped && (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {RATINGS.map((r) => (
                <button
                  key={r.key}
                  disabled={submitting}
                  onClick={() => handleRate(r.key)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium text-white transition disabled:opacity-50 ${r.className}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
