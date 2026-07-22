import { createContext, useContext, useState } from 'react'
import { authApi } from '../api'
import { clearTokens, setTokens } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [username, setUsername] = useState(() => localStorage.getItem('auth_username'))
  const [error, setError] = useState(null)

  async function login(usernameInput, password) {
    setError(null)
    try {
      const { data } = await authApi.login(usernameInput, password)
      setTokens({ access: data.access, refresh: data.refresh })
      localStorage.setItem('auth_username', usernameInput)
      setUsername(usernameInput)
    } catch {
      setError('Неверное имя пользователя или пароль')
      throw new Error('login failed')
    }
  }

  async function register(usernameInput, email, password) {
    setError(null)
    try {
      await authApi.register(usernameInput, email, password)
      await login(usernameInput, password)
    } catch {
      setError('Не удалось зарегистрироваться — возможно, имя пользователя занято')
      throw new Error('registration failed')
    }
  }

  function logout() {
    clearTokens()
    setUsername(null)
  }

  const value = {
    username,
    isAuthenticated: Boolean(username),
    login,
    register,
    logout,
    error,
    clearError: () => setError(null),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
