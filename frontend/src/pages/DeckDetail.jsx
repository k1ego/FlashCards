import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { cardsApi, decksApi } from '../api'
import { LANGUAGE_OPTIONS } from './DecksList'

function slugify(text) {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9а-яё]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'deck'
  )
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function CardRow({ card, isOwner, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [front, setFront] = useState(card.front_text)
  const [back, setBack] = useState(card.back_text)

  async function save() {
    await onUpdate(card.id, { front_text: front, back_text: back })
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 sm:flex-row">
        <input
          className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          value={front}
          onChange={(e) => setFront(e.target.value)}
        />
        <input
          className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          value={back}
          onChange={(e) => setBack(e.target.value)}
        />
        <div className="flex gap-2">
          <button
            onClick={save}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Сохранить
          </button>
          <button
            onClick={() => setEditing(false)}
            className="rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-100"
          >
            Отмена
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex flex-1 flex-col gap-1 sm:flex-row sm:gap-4">
        <span className="flex-1 text-sm text-slate-900">{card.front_text}</span>
        <span className="flex-1 text-sm text-slate-500">{card.back_text}</span>
      </div>
      {isOwner && (
        <div className="flex shrink-0 gap-1">
          <button
            onClick={() => setEditing(true)}
            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
          >
            Изменить
          </button>
          <button
            onClick={() => onDelete(card.id)}
            className="rounded-lg px-2 py-1 text-xs font-medium text-red-500 hover:bg-red-50"
          >
            Удалить
          </button>
        </div>
      )}
    </div>
  )
}

export default function DeckDetail() {
  const { deckId } = useParams()
  const navigate = useNavigate()
  const [deck, setDeck] = useState(null)
  const [cards, setCards] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [newCard, setNewCard] = useState({ front_text: '', back_text: '' })
  const [addMode, setAddMode] = useState('single')
  const [bulkText, setBulkText] = useState('')
  const [bulkError, setBulkError] = useState(null)
  const [bulkSubmitting, setBulkSubmitting] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [deckRes, cardsRes] = await Promise.all([
        decksApi.get(deckId),
        cardsApi.list(deckId),
      ])
      setDeck(deckRes.data)
      setCards(cardsRes.data)
    } catch {
      setError('Не удалось загрузить колоду')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckId])

  async function handleAddCard(event) {
    event.preventDefault()
    const { data } = await cardsApi.create(deckId, newCard)
    setCards((prev) => [...prev, data])
    setNewCard({ front_text: '', back_text: '' })
  }

  async function handleBulkAdd(event) {
    event.preventDefault()
    setBulkError(null)
    setBulkSubmitting(true)
    try {
      const { data } = await cardsApi.bulkCreate(deckId, bulkText)
      setCards((prev) => [...prev, ...data])
      setBulkText('')
    } catch (err) {
      setBulkError(
        err.response?.data?.detail || 'Не удалось разобрать список. Проверьте формат строк.'
      )
    } finally {
      setBulkSubmitting(false)
    }
  }

  async function handleUpdateCard(cardId, patch) {
    const { data } = await cardsApi.update(cardId, patch)
    setCards((prev) => prev.map((c) => (c.id === cardId ? data : c)))
  }

  async function handleDeleteCard(cardId) {
    await cardsApi.remove(cardId)
    setCards((prev) => prev.filter((c) => c.id !== cardId))
  }

  async function handleDeleteDeck() {
    if (!window.confirm('Удалить колоду вместе со всеми карточками?')) return
    await decksApi.remove(deckId)
    navigate('/decks')
  }

  async function handleExport(format) {
    const { data } = await decksApi.export(deckId, format)
    downloadBlob(data, `${slugify(deck.title)}.${format}`)
  }

  async function handleLanguageChange(language) {
    const { data } = await decksApi.update(deckId, { language })
    setDeck(data)
  }

  if (loading) return <p className="text-sm text-slate-400">Загрузка…</p>
  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!deck) return null

  return (
    <div>
      <Link to="/decks" className="mb-4 inline-block text-sm text-indigo-600 hover:underline">
        ← Все колоды
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{deck.title}</h1>
          {deck.description && <p className="mt-1 text-sm text-slate-500">{deck.description}</p>}
          <p className="mt-1 text-xs text-slate-400">
            {cards.length} {cards.length === 1 ? 'карточка' : 'карточек'}
            {deck.is_public && ' · публичная'}
          </p>
          {deck.is_owner ? (
            <select
              value={deck.language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="mt-2 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 focus:border-indigo-500 focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            deck.language && (
              <p className="mt-1 text-xs text-slate-400">
                Язык: {LANGUAGE_OPTIONS.find((o) => o.value === deck.language)?.label}
              </p>
            )
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate(`/study/${deckId}`)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Учить
          </button>
          <button
            onClick={() => handleExport('json')}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Экспорт JSON
          </button>
          <button
            onClick={() => handleExport('csv')}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Экспорт CSV
          </button>
          {deck.is_owner && (
            <button
              onClick={handleDeleteDeck}
              className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Удалить колоду
            </button>
          )}
        </div>
      </div>

      {deck.is_owner && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex gap-1">
            <button
              type="button"
              onClick={() => setAddMode('single')}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                addMode === 'single'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              По одной
            </button>
            <button
              type="button"
              onClick={() => setAddMode('bulk')}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                addMode === 'bulk'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              Списком
            </button>
          </div>

          {addMode === 'single' ? (
            <form onSubmit={handleAddCard} className="flex flex-col gap-2 sm:flex-row">
              <input
                placeholder="Лицевая сторона"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={newCard.front_text}
                onChange={(e) => setNewCard({ ...newCard, front_text: e.target.value })}
                required
                autoFocus
              />
              <input
                placeholder="Обратная сторона"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={newCard.back_text}
                onChange={(e) => setNewCard({ ...newCard, back_text: e.target.value })}
                required
              />
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Добавить
              </button>
            </form>
          ) : (
            <form onSubmit={handleBulkAdd}>
              <p className="mb-2 text-xs text-slate-500">
                По одной паре в строке: <code className="rounded bg-slate-100 px-1">слово - перевод</code>.
                Также подойдёт вставка из Excel/Google Таблиц (разделитель — Tab) или CSV (запятая).
              </p>
              <textarea
                placeholder={'hola - hello\ngato - cat\nperro - dog'}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                rows={6}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                required
              />
              {bulkError && <p className="mt-2 text-sm text-red-600">{bulkError}</p>}
              <button
                type="submit"
                disabled={bulkSubmitting}
                className="mt-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {bulkSubmitting ? 'Добавляем…' : 'Добавить все'}
              </button>
            </form>
          )}
        </div>
      )}

      {cards.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-400">В этой колоде пока нет карточек.</p>
      ) : (
        <div className="space-y-2">
          {cards.map((card) => (
            <CardRow
              key={card.id}
              card={card}
              isOwner={deck.is_owner}
              onUpdate={handleUpdateCard}
              onDelete={handleDeleteCard}
            />
          ))}
        </div>
      )}
    </div>
  )
}
