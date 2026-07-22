import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const linkClasses = ({ isActive }) =>
  `px-3 py-2 rounded-lg text-sm font-medium transition ${
    isActive ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
  }`

export default function Layout() {
  const { username, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3 sm:gap-6">
            <span className="text-lg font-bold text-indigo-600">🃏 Flashcards</span>
            <nav className="flex gap-1">
              <NavLink to="/decks" className={linkClasses} end>
                Колоды
              </NavLink>
              <NavLink to="/stats" className={linkClasses}>
                Статистика
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600 sm:gap-3">
            <span className="hidden sm:inline">{username}</span>
            <button
              onClick={handleLogout}
              className="rounded-lg px-3 py-2 font-medium text-slate-600 transition hover:bg-slate-100"
            >
              Выйти
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
