import { useState } from 'react'
import { PortalToggle } from '../../components/PortalToggle'
import { ThemeToggle } from '../../components/ThemeToggle'
import { DEMO_ACCOUNTS, useAdminAuth } from '../context/AuthContext'
import { Icon } from '../components/AdminIcons'

export function AdminLoginPage({ onBackToUpload, onSwitchPortal }) {
  const { login } = useAdminAuth()
  const [email, setEmail] = useState('admin@c2hportal.com')
  const [password, setPassword] = useState('Admin@123')
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const result = login(email, password)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError('')
  }

  const fillAccount = (account) => {
    setEmail(account.email)
    setPassword(account.password)
    setError('')
  }

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-left">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div className="admin-brand-group">
              <span className="admin-brand-mark">C2H</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>Admin Portal</div>
                <div className="adm-card-sub">Internal Recruitment Operations</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <PortalToggle
                activePortal="admin"
                onSwitch={onSwitchPortal || ((p) => p === 'upload' && onBackToUpload?.())}
                compact
              />
              <ThemeToggle compact />
            </div>
          </div>

          <div>
            <h1 className="adm-page-title">Sign in to workspace</h1>
            <p className="adm-page-subtitle">
              Manage clients, requirements, candidates, screening, placements, contracts, and finance.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div className="adm-form-field">
              <label className="adm-form-label" htmlFor="admin-email">
                Work Email
              </label>
              <input
                id="admin-email"
                type="email"
                className="adm-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="adm-form-field">
              <label className="adm-form-label" htmlFor="admin-password">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                className="adm-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div
                style={{
                  background: 'var(--error-bg)',
                  border: '1px solid var(--error-border)',
                  color: 'var(--error-text)',
                  padding: '9px 12px',
                  borderRadius: 9,
                  fontSize: 12.5,
                }}
                role="alert"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="adm-btn adm-btn-primary"
              style={{ padding: '11px 16px', marginTop: 4 }}
            >
              Sign in to Admin Portal
            </button>
          </form>

          <p className="adm-card-sub" style={{ fontSize: 12 }}>
            Demo authentication only (frontend-only mode). Data is stored locally in your browser via <code>localStorage</code>.
          </p>
        </div>

        <div className="admin-login-right">
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11.5,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: '#a5b4fc',
                marginBottom: 10,
              }}
            >
              <Icon name="settings" size={14} />
              Dummy Login Credentials
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 6 }}>
              Quick-fill demo accounts
            </h2>
            <p style={{ fontSize: 13, color: '#94a3b8' }}>
              Click any role below to populate its credentials and sign in.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <div className="demo-cred-card" key={acc.email}>
                <div className="demo-cred-head">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: '#fff' }}>
                      {acc.role}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{acc.name}</div>
                  </div>
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary adm-btn-sm"
                    onClick={() => fillAccount(acc)}
                  >
                    Use credentials
                  </button>
                </div>
                <div className="demo-cred-meta">
                  Email: {acc.email}
                  <br />
                  Pass: {acc.password}
                </div>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
            Includes all 13 internal recruitment modules: Dashboard, Clients, Requirements, Candidates, Screening, Matching, Submissions, Interviews, Placements, Contracts, Finance, Vendors & Settings.
          </div>
        </div>
      </div>
    </div>
  )
}
