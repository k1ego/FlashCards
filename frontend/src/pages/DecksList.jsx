import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { decksApi } from '../api'
import ImportDeckModal from '../components/ImportDeckModal'

export const LANGUAGE_OPTIONS = [
  { value: '', label: 'Язык не указан' },
  { value: 'en-US', label: 'Английский' },
  { value: 'es-ES', label: 'Испанский' },
  { value: 'de-DE', label: 'Немецкий' },
  { value: 'fr-FR', label: 'Французский' },
  { value: 'ru-RU', label: 'Русский' },
]

function DeckCard({ deck, onStudy }) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-900">{deck.title}</h3>
          {deck.is_public && (
            <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
              публичная
            </span>
          )}
        </div>
        {deck.description && (
          <p className="mt-1 line-clamp-2 text-sm text-slate-500">{deck.description}</p>
        )}
        <p className="mt-2 text-xs text-slate-400">
          {deck.card_count} {deck.card_count === 1 ? 'карточка' : 'карточек'}
          {!deck.is_owner && ` · автор: ${deck.owner}`}
        </p>
      </div>
      <div className="mt-4 flex gap-2">
        <button
          onClick={() => onStudy(deck)}
          className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          Учить
        </button>
        <Link
          to={`/decks/${deck.id}`}
          className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-center text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Открыть
        </Link>
      </div>
    </div>
  )
}

export default function DecksList() {
  const [tab, setTab] = useState('mine')
  const [decks, setDecks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', is_public: false, language: '' })
  const navigate = useNavigate()

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const { data } = tab === 'mine' ? await decksApi.listMine() : await decksApi.listPublic()
      setDecks(data)
    } catch {
      setError('Не удалось загрузить колоды')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  async function handleCreate(event) {
    event.preventDefault()
    await decksApi.create(form)
    setForm({ title: '', description: '', is_public: false, language: '' })
    setShowCreate(false)
    if (tab === 'mine') load()
  }

  function handleStudy(deck) {
    navigate(`/study/${deck.id}`)
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Колоды</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowImport(true)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Импорт
          </button>
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
          >
            + Новая колода
          </button>
        </div>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="mb-6 space-y-3 rounded-xl border border-slate-200 bg-white p-4"
        >
          <input
            placeholder="Название колоды"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
            autoFocus
          />
          <textarea
            placeholder="Описание (необязательно)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={2}
          />
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Изучаемый язык (для произношения слов вслух)
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={form.is_public}
              onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
            />
            Сделать колоду публичной
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Создать
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-50"
            >
              Отмена
            </button>
          </div>
        </form>
      )}

      <div className="mb-4 flex gap-1 border-b border-slate-200">
        {[
          { key: 'mine', label: 'Мои колоды' },
          { key: 'public', label: 'Публичные' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium transition ${
              tab === t.key
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-sm text-slate-400">Загрузка…</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && !error && decks.length === 0 && (
        <p className="py-12 text-center text-sm text-slate-400">
          {tab === 'mine' ? 'У вас пока нет колод — создайте первую.' : 'Публичных колод пока нет.'}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {decks.map((deck) => (
          <DeckCard key={deck.id} deck={deck} onStudy={handleStudy} />
        ))}
      </div>

      {showImport && (
        <ImportDeckModal
          onClose={() => setShowImport(false)}
          onImported={() => {
            setShowImport(false)
            if (tab === 'mine') load()
          }}
        />
      )}
    </div>
  )
}
