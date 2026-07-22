import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { statsApi } from '../api'

const STATUS_LABELS = { new: 'Новые', learning: 'В процессе', mastered: 'Изучено' }
const STATUS_COLORS = { new: '#94a3b8', learning: '#f59e0b', mastered: '#10b981' }

function StatTile({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

function formatShortDate(isoDate) {
  const d = new Date(isoDate)
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
}

export default function Stats() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    statsApi
      .get()
      .then(({ data }) => setStats(data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="text-sm text-slate-400">Загрузка…</p>
  if (!stats) return null

  const chartData = stats.reviews_by_day.map((d) => ({ ...d, label: formatShortDate(d.date) }))
  const pieData = Object.entries(stats.cards_by_status).map(([key, value]) => ({
    key,
    name: STATUS_LABELS[key],
    value,
  }))
  const totalCards = pieData.reduce((sum, d) => sum + d.value, 0)

  return (
    <div>
      <h1 className="mb-6 text-xl font-bold text-slate-900">Статистика</h1>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Серия дней подряд" value={stats.streak} hint="days streak" />
        <StatTile label="Повторений сегодня" value={stats.total_reviews_today} />
        <StatTile label="Всего карточек" value={totalCards} />
      </div>

      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="mb-4 text-sm font-semibold text-slate-700">Повторения за 30 дней</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData}>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              interval={2}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              width={28}
            />
            <Tooltip
              cursor={{ fill: '#eef2ff' }}
              contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#e2e8f0' }}
            />
            <Bar dataKey="count" name="Повторений" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="mb-4 text-sm font-semibold text-slate-700">Карточки по статусу</h2>
        {totalCards === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Пока нет своих карточек — создайте колоду и начните учить.
          </p>
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <ResponsiveContainer width="100%" height={200} className="sm:w-1/2">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80}>
                  {pieData.map((entry) => (
                    <Cell key={entry.key} fill={STATUS_COLORS[entry.key]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {pieData.map((entry) => (
                <div key={entry.key} className="flex items-center gap-2 text-sm">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[entry.key] }}
                  />
                  <span className="text-slate-600">{entry.name}</span>
                  <span className="font-medium text-slate-900">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
