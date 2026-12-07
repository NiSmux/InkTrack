import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, decodeJwt, tokens } from './api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (tokens.access ? tokens.user : null))
  const [role, setRole] = useState(() => (tokens.access ? decodeJwt(tokens.access)?.role ?? null : null))

  const apply = useCallback((d) => {
    tokens.save(d)
    setUser(d.user)
    setRole(decodeJwt(d.access_token)?.role ?? d.user.role)
  }, [])

  const reset = useCallback(() => { tokens.clear(); setUser(null); setRole(null) }, [])

  // Kai nepavyksta atnaujinti sesijos, API klientas išvalo žetonus ir praneša čia
  useEffect(() => {
    window.addEventListener('inktrack:session-lost', reset)
    return () => window.removeEventListener('inktrack:session-lost', reset)
  }, [reset])

  // Sinchronizuoja rolę su naujausiu access žetonu (pasikeičia po refresh)
  useEffect(() => {
    const id = setInterval(() => {
      if (tokens.access) setRole(decodeJwt(tokens.access)?.role ?? null)
    }, 30000)
    return () => clearInterval(id)
  }, [])

  // Pasitikriname, ar išsaugotas žetonas dar tinka (gali būti atnaujintas automatiškai)
  useEffect(() => {
    if (!tokens.access) return
    api.get('/auth/me').then((u) => { setUser(u); tokens.saveUser(u); setRole(decodeJwt(tokens.access)?.role ?? u.role) }).catch(() => {})
  }, [])

  const login = async (email, password) => apply(await api.post('/auth/login', { email, password }, { auth: false }))
  const register = async (data) => apply(await api.post('/auth/register', data, { auth: false }))
  const logout = async () => {
    try { await api.post('/auth/logout', () => ({ refresh_token: tokens.refresh })) } catch { /* jau nebegalioja */ }
    reset() // žetonai pašalinami ir kliento pusėje
  }
  const updateUser = (u) => { setUser(u); tokens.saveUser(u) }

  const value = useMemo(() => ({
    user, role, isAuth: !!user,
    isModerator: role === 'moderator' || role === 'admin',
    isAdmin: role === 'admin',
    login, register, logout, updateUser,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [user, role])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
