import { useState } from 'react'
import { decksApi } from '../api'

export default function ImportDeckModal({ onClose, onImported }) {
  const [file, setFile] = useState(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (!file) return
    setSubmitting(true)
    setError(null)
    try {
      await decksApi.import(file, title || undefined)
      onImported()
    } catch {
      setError('Не удалось импортировать файл. Проверьте формат (JSON или CSV).')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="mb-1 text-lg font-semibold text-slate-900">Импорт колоды</h2>
        <p className="mb-4 text-sm text-slate-500">
          Файл JSON (title, description, cards) или CSV с колонками front_text, back_text.
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="file"
            accept=".json,.csv"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700"
            required
          />
          <input
            placeholder="Название (для CSV, необязательно)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={submitting || !file}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Импортируем…' : 'Импортировать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
