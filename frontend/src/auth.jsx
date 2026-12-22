import { createContext, useContext, useEffect, useState } from 'react'
import { toast } from './components/Toast.jsx'
import { api, getToken, setToken } from './api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(!getToken())
  const [modal, setModal] = useState(null) // 'login' | 'signup' | null

  useEffect(() => {
    if (!getToken()) return
    api('/auth/me').then((d) => setUser(d.user)).catch(() => setToken(null)).finally(() => setReady(true))
  }, [])

  // Log in / log out in another tab: follow it here too
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== 'sb-token') return
      if (!e.newValue) { setUser(null); return }
      api('/auth/me').then((d) => setUser(d.user)).catch(() => setUser(null))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const finish = (d) => { setToken(d.token); setUser(d.user); setModal(null); return d.user }
  // Keep the book loader on screen for a moment so it is seen, then finish
  const slow = async (call, isNew) => {
    const started = Date.now()
    const pause = () => new Promise((r) => setTimeout(r, Math.max(0, 700 - (Date.now() - started))))
    try {
      const d = await call; await pause()
      const u = finish(d)
      const first = d.user.name.split(' ')[0]
      toast({ title: isNew ? `Welcome to Saar Books, ${first}!` : `Welcome back, ${first}!`, text: isNew ? 'Your account is ready.' : `Signed in as ${d.user.email}`, avatar: first[0]?.toUpperCase() })
      return u
    } catch (e) { await pause(); throw e }
  }
  const login = (email, password) => slow(api('/auth/login', { method: 'POST', body: { email, password } }))
  const register = (name, email, password) => slow(api('/auth/register', { method: 'POST', body: { name, email, password } }), true)
  const logout = () => { setToken(null); setUser(null) }

  return (
    <AuthContext.Provider value={{ user, ready, login, register, logout, modal, openLogin: () => setModal('login'), openSignup: () => setModal('signup'), setModal }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
