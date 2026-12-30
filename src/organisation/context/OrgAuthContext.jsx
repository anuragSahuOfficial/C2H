import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const ORG_AUTH_STORAGE_KEY = 'c2h_org_session_v1'

// eslint-disable-next-line react-refresh/only-export-components
export const DEMO_ORG_ACCOUNTS = [
  {
    name: 'Priya Menon',
    email: 'priya.menon@finedge.example.com',
    password: 'Org@123',
    role: 'VP Engineering',
    clientId: 'CL-101',
    clientName: 'FinEdge Technologies',
    city: 'Bengaluru',
  },
  {
    name: 'Deepak Joshi',
    email: 'deepak@nexacloud.example.com',
    password: 'Org@123',
    role: 'Director of Platform',
    clientId: 'CL-102',
    clientName: 'NexaCloud Systems',
    city: 'Hyderabad',
  },
  {
    name: 'Neha Gokhale',
    email: 'neha@medpulse.example.com',
    password: 'Org@123',
    role: 'Head of HR',
    clientId: 'CL-103',
    clientName: 'MedPulse Health',
    city: 'Pune',
  },
]

const OrgAuthContext = createContext(null)

function loadSession() {
  try {
    const raw = localStorage.getItem(ORG_AUTH_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function OrgAuthProvider({ children }) {
  const [user, setUser] = useState(() => loadSession())

  const login = useCallback((email, password) => {
    const normalized = String(email || '').trim().toLowerCase()
    const match = DEMO_ORG_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === normalized && acc.password === password,
    )

    if (!match) {
      return {
        ok: false,
        error: 'Invalid email or password. Use one of the demo organisation credentials below.',
      }
    }

    const session = {
      name: match.name,
      email: match.email,
      role: match.role,
      clientId: match.clientId,
      clientName: match.clientName,
      city: match.city,
      loggedInAt: new Date().toISOString(),
    }

    setUser(session)
    try {
      localStorage.setItem(ORG_AUTH_STORAGE_KEY, JSON.stringify(session))
    } catch {
      // Ignore storage quota errors
    }
    return { ok: true, user: session }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    try {
      localStorage.removeItem(ORG_AUTH_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }, [])

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), login, logout }),
    [user, login, logout],
  )

  return <OrgAuthContext.Provider value={value}>{children}</OrgAuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOrgAuth() {
  const ctx = useContext(OrgAuthContext)
  if (!ctx) {
    throw new Error('useOrgAuth must be used inside OrgAuthProvider')
  }
  return ctx
}
