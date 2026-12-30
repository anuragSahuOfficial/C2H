import { useState } from 'react'
import { Icon } from '../../admin/components/AdminIcons'
import { PortalToggle } from '../../components/PortalToggle'
import { ThemeToggle } from '../../components/ThemeToggle'
import { DEMO_ORG_ACCOUNTS, useOrgAuth } from '../context/OrgAuthContext'

export function OrganisationLoginPage({ onSwitchPortal }) {
  const { login } = useOrgAuth()
  const [email, setEmail] = useState(DEMO_ORG_ACCOUNTS[0].email)
  const [password, setPassword] = useState(DEMO_ORG_ACCOUNTS[0].password)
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
              <span className="org-brand-mark">ORG</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>Organisation Portal</div>
                <div className="adm-card-sub">Client Hiring & C2H Workspace</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <PortalToggle
                activePortal="organisation"
                onSwitch={onSwitchPortal}
                compact
              />
              <ThemeToggle compact />
            </div>
          </div>

          <div>
            <h1 className="adm-page-title">Sign in as Client / Organisation</h1>
            <p className="adm-page-subtitle">
              Submit contract requirements, review recommended candidates, schedule interviews, provide feedback, and confirm C2H engagements.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div className="adm-form-field">
              <label className="adm-form-label" htmlFor="org-email">
                Organisation Email
              </label>
              <input
                id="org-email"
                type="email"
                className="adm-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="adm-form-field">
              <label className="adm-form-label" htmlFor="org-password">
                Password
              </label>
              <input
                id="org-password"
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
              className="adm-btn org-btn-primary"
              style={{ padding: '11px 16px', marginTop: 4 }}
            >
              Sign in to Organisation Portal
            </button>
          </form>

          <p className="adm-card-sub" style={{ fontSize: 12 }}>
            Demo client authentication (frontend-only mode). Shares live data with TalentBridge Admin and Candidate Portal via <code>localStorage</code>.
          </p>
        </div>

        <div className="admin-login-right org-login-right">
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
                color: '#7dd3fc',
                marginBottom: 10,
              }}
            >
              <Icon name="clients" size={14} />
              Dummy Organisation Credentials
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 6 }}>
              Quick-fill client accounts
            </h2>
            <p style={{ fontSize: 13, color: '#bae6fd' }}>
              Each account views its own requirements, recommended candidates, interviews, and C2H engagements.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {DEMO_ORG_ACCOUNTS.map((acc) => (
              <div className="demo-cred-card" key={acc.email}>
                <div className="demo-cred-head">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: '#fff' }}>
                      {acc.clientName}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#bae6fd' }}>
                      {acc.name} · {acc.role}
                    </div>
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

          <div style={{ fontSize: 11.5, color: '#bae6fd' }}>
            Covers every Client / Organisation step: 1. Submit Contract Requirement · 8. Review Recommended Candidates · 9. Schedule Client Interview · 10. Provide Feedback · 11. Select Candidate? · 12. Confirm Engagement (C2H).
          </div>
        </div>
      </div>
    </div>
  )
}
