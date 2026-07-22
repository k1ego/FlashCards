import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import DeckDetail from './pages/DeckDetail'
import DecksList from './pages/DecksList'
import Login from './pages/Login'
import Register from './pages/Register'
import Stats from './pages/Stats'
import Study from './pages/Study'

function Home() {
  const { isAuthenticated } = useAuth()
  return <Navigate to={isAuthenticated ? '/decks' : '/login'} replace />
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/decks" element={<DecksList />} />
          <Route path="/decks/:deckId" element={<DeckDetail />} />
          <Route path="/study/:deckId" element={<Study />} />
          <Route path="/stats" element={<Stats />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
