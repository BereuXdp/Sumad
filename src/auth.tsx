import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { UNAUTHORIZED_EVENT } from './api/client'
import { auth } from './api/endpoints'
import { mockUser } from './api/mock'
import type { CurrentUser } from './api/types'

// Modo demonstração: depois de um login real recusado, a tela oferece entrar com dados fictícios.
// Só existe em `npm run dev` com VITE_AUTH_BYPASS=1 — o build de produção nunca libera.
export const AUTH_BYPASS = import.meta.env.DEV && import.meta.env.VITE_AUTH_BYPASS === '1'
const DEMO_KEY = 'sumad:demo-user'

// Diagnóstico só em dev: registra boot/login para entender sessões que somem entre recarregamentos.
function authLog(event: string) {
  if (!import.meta.env.DEV) return
  try {
    const log = JSON.parse(localStorage.getItem('sumad:auth-log') ?? '[]') as string[]
    log.push(`${new Date().toISOString()} ${event}`)
    localStorage.setItem('sumad:auth-log', JSON.stringify(log.slice(-30)))
  } catch { /* sem storage */ }
}

type Mode = 'api' | 'demo'

type AuthState = {
  status: 'loading' | 'authenticated' | 'anonymous'
  mode: Mode
  user: CurrentUser | null
  login: (email: string, password: string) => Promise<void>
  loginDemo: (email: string) => void
  logout: () => Promise<void>
  can: (permission: string) => boolean
}

const AuthContext = createContext<AuthState | null>(null)

function readDemo(): CurrentUser | null {
  try {
    const raw = sessionStorage.getItem(DEMO_KEY)
    return raw ? (JSON.parse(raw) as CurrentUser) : null
  } catch {
    return null
  }
}

function writeDemo(u: CurrentUser | null) {
  try {
    if (u) sessionStorage.setItem(DEMO_KEY, JSON.stringify(u))
    else sessionStorage.removeItem(DEMO_KEY)
  } catch { /* sem storage: o modo demo dura só até recarregar */ }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [mode, setMode] = useState<Mode>('api')
  const [status, setStatus] = useState<AuthState['status']>('loading')

  const enter = useCallback((u: CurrentUser, m: Mode) => {
    setUser(u)
    setMode(m)
    setStatus('authenticated')
  }, [])

  useEffect(() => {
    auth.me()
      .then((u) => { authLog('boot: sessão ok'); enter(u, 'api') })
      .catch(() => {
        authLog('boot: sem sessão')
        const demo = AUTH_BYPASS ? readDemo() : null
        if (demo) enter(demo, 'demo')
        else setStatus('anonymous')
      })

    const onUnauthorized = () => { setUser(null); setStatus('anonymous') }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
  }, [enter])

  const login = useCallback(async (email: string, password: string) => {
    await auth.login(email, password)
    authLog('login: aceito pelo servidor')
    // Confirma que o cookie de sessão ficou salvo; senão o próximo recarregamento voltaria ao login sem explicação.
    try {
      enter(await auth.me(), 'api')
      authLog('login: me ok (cookie salvo)')
    } catch {
      authLog('login: me falhou (cookie não salvo)')
      throw new Error('O login foi aceito, mas o navegador não guardou o cookie de sessão. Recarregue e tente de novo; se repetir, me avise.')
    }
  }, [enter])

  // Entrada explícita no modo demo (só existe com AUTH_BYPASS) — nunca automática, para não mascarar erro de senha.
  const loginDemo = useCallback((email: string) => {
    if (!AUTH_BYPASS) return
    const demo = mockUser(email || 'demo@empresa.com')
    writeDemo(demo)
    enter(demo, 'demo')
  }, [enter])

  const logout = useCallback(async () => {
    try {
      if (mode === 'api') await auth.logout()
    } finally {
      writeDemo(null)
      setUser(null)
      setStatus('anonymous')
    }
  }, [mode])

  const can = useCallback(
    (p: string) => !!user && (user.is_superuser || user.permissions.includes(p)),
    [user],
  )

  const value = useMemo(() => ({ status, mode, user, login, loginDemo, logout, can }), [status, mode, user, login, loginDemo, logout, can])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}
