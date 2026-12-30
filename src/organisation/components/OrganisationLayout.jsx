import { useState } from 'react'
import { Icon } from '../../admin/components/AdminIcons'
import { useAdminData } from '../../admin/context/AdminDataContext'
import { ThemeToggle } from '../../components/ThemeToggle'
import { useOrgAuth } from '../context/OrgAuthContext'

const ORG_NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [{ id: 'dashboard', label: 'Client Dashboard', icon: 'dashboard' }],
  },
  {
    label: 'Client Hiring Flow',
    items: [
      { id: 'requirements', label: '1. Contract Requirements', icon: 'requirements' },
      { id: 'candidates', label: '8. Recommended Candidates', icon: 'candidates' },
      { id: 'interviews', label: '9. Client Interviews', icon: 'interviews' },
      { id: 'feedback', label: '10–11. Feedback & Select', icon: 'screening' },
      { id: 'engagements', label: '12. Confirm C2H Engagement', icon: 'placements' },
    ],
  },
  {
    label: 'Organisation',
    items: [{ id: 'profile', label: 'Org Profile & Access', icon: 'settings' }],
  },
]

const ALL_NAV_LABELS = ORG_NAV_SECTIONS.flatMap((s) => s.items).reduce((acc, item) => {
  acc[item.id] = item.label
  return acc
}, {})

export function OrganisationLayout({ activeModule, onNavigate, onSwitchPortal, children }) {
  const { user, logout } = useOrgAuth()
  const { data, markAllNotificationsRead } = useAdminData()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  const orgClient = data.clients.find((c) => c.id === user?.clientId)
  const orgName = orgClient?.name || user?.clientName || 'Organisation'

  const pendingReviewCount = data.submissions.filter(
    (s) => s.clientId === user?.clientId && (s.status === 'Submitted' || s.status === 'Hold'),
  ).length

  const pendingConfirmCount = data.placements.filter(
    (p) => p.clientId === user?.clientId && !p.clientConfirmed,
  ).length

  const unreadCount = data.notifications.filter((n) => !n.read).length

  const handleSelect = (id) => {
    onNavigate(id)
    setSidebarOpen(false)
  }

  return (
    <div className="admin-shell org-shell">
      <div
        className={`admin-sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-brand">
          <div className="admin-brand-group">
            <span className="org-brand-mark">ORG</span>
            <div style={{ minWidth: 0 }}>
              <div className="admin-brand-title">{orgName}</div>
              <div className="admin-brand-sub">Client / Organisation Portal</div>
            </div>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Organisation navigation">
          {ORG_NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <div className="admin-nav-section-label">{section.label}</div>
              <div className="admin-nav-list">
                {section.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`admin-nav-item ${activeModule === item.id ? 'active' : ''}`}
                    onClick={() => handleSelect(item.id)}
                  >
                    <span className="admin-nav-item-left">
                      <Icon name={item.icon} size={16} />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'candidates' && pendingReviewCount > 0 && (
                      <span className="admin-nav-badge">{pendingReviewCount}</span>
                    )}
                    {item.id === 'engagements' && pendingConfirmCount > 0 && (
                      <span className="admin-nav-badge">{pendingConfirmCount}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <button
            type="button"
            className="admin-nav-item"
            onClick={() => onSwitchPortal('upload')}
          >
            <span className="admin-nav-item-left">
              <Icon name="upload" size={16} />
              <span>Candidate Portal</span>
            </span>
          </button>
          <button
            type="button"
            className="admin-nav-item"
            onClick={() => onSwitchPortal('admin')}
          >
            <span className="admin-nav-item-left">
              <Icon name="clients" size={16} />
              <span>Admin (TalentBridge)</span>
            </span>
          </button>
          <button type="button" className="admin-nav-item" onClick={logout}>
            <span className="admin-nav-item-left">
              <Icon name="logout" size={16} />
              <span>Sign out</span>
            </span>
          </button>
        </div>
      </aside>

      <div className="admin-main-wrap">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle navigation menu"
            >
              <Icon name="menu" size={18} />
            </button>
            <div className="admin-topbar-title">
              {ALL_NAV_LABELS[activeModule] || 'Client Dashboard'}
            </div>
          </div>

          <div className="admin-topbar-right" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <ThemeToggle compact />

            <div className="admin-notif-wrap">
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
              >
                <Icon name="bell" size={17} />
                {unreadCount > 0 && <span className="admin-notif-dot">{unreadCount}</span>}
              </button>

              {notifOpen && (
                <div className="admin-notif-popover">
                  <div className="admin-notif-head">
                    <span>Notifications</span>
                    <button
                      type="button"
                      className="adm-btn-link"
                      onClick={() => {
                        markAllNotificationsRead()
                        setNotifOpen(false)
                      }}
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="admin-notif-list">
                    {data.notifications.length === 0 ? (
                      <div className="adm-empty">No notifications</div>
                    ) : (
                      data.notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`admin-notif-item ${n.read ? '' : 'unread'}`}
                        >
                          <div className="admin-notif-title">{n.title}</div>
                          <div className="admin-notif-detail">{n.detail}</div>
                          <div className="admin-notif-time">{n.time}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="admin-content">{children}</main>
      </div>
    </div>
  )
}
