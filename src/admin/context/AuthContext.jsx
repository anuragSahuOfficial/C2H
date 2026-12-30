import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const AUTH_STORAGE_KEY = 'c2h_admin_session_v1'

// eslint-disable-next-line react-refresh/only-export-components
export const DEMO_ACCOUNTS = [
  {
    name: 'Anurag Verma',
    email: 'admin@c2hportal.com',
    password: 'Admin@123',
    role: 'Super Admin',
    department: 'Leadership',
  },
  {
    name: 'Meera Nair',
    email: 'recruiter@c2hportal.com',
    password: 'Recruit@123',
    role: 'Senior Recruiter',
    department: 'Talent Acquisition',
  },
  {
    name: 'Kavita Deshmukh',
    email: 'finance@c2hportal.com',
    password: 'Finance@123',
    role: 'Finance Manager',
    department: 'Finance & Billing',
  },
]

const AuthContext = createContext(null)

function loadSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadSession())

  const login = useCallback((email, password) => {
    const normalized = String(email || '').trim().toLowerCase()
    const match = DEMO_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === normalized && acc.password === password,
    )

    if (!match) {
      return {
        ok: false,
        error: 'Invalid email or password. Use one of the demo credentials below.',
      }
    }

    const session = {
      name: match.name,
      email: match.email,
      role: match.role,
      department: match.department,
      loggedInAt: new Date().toISOString(),
    }

    setUser(session)
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
    return { ok: true, user: session }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }, [])

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), login, logout }),
    [user, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAdminAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AuthProvider')
  }
  return ctx
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOptionalAdminAuth() {
  return useContext(AuthContext)
}
