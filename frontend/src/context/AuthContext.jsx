import { createContext, useContext, useEffect, useState } from 'react'
import { authService } from '../services/housingServices'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const expireSession = () => setUser(null)
    window.addEventListener('fairhousing:session-expired', expireSession)
    let token
    try { token = window.localStorage.getItem('token') } catch { /* Storage may be disabled for this origin. */ }
    if (!token) { setLoading(false); return () => window.removeEventListener('fairhousing:session-expired', expireSession) }
    authService.getCurrentUser()
      .then(({ data }) => setUser(data))
      .catch(() => { try { window.localStorage.removeItem('token') } catch { /* Ignore unavailable storage. */ } })
      .finally(() => setLoading(false))
    return () => window.removeEventListener('fairhousing:session-expired', expireSession)
  }, [])

  const login = async (credentials) => {
    const { data } = await authService.login(credentials)
    try { window.localStorage.setItem('token', data.access_token) } catch { /* Keep the signed-in session active for this tab. */ }
    setUser(data.user)
    return data.user
  }
  const register = async (payload) => {
    await authService.register(payload)
    return login({ username: payload.username, password: payload.password })
  }
  const logout = () => { try { window.localStorage.removeItem('token') } catch { /* Ignore unavailable storage. */ }; setUser(null) }

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
