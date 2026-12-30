import { useState } from 'react'
import { ThemeToggle } from '../../components/ThemeToggle'
import { useAdminData } from '../context/AdminDataContext'
import { useAdminAuth } from '../context/AuthContext'
import { Icon } from './AdminIcons'

const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [{ id: 'dashboard', label: 'Admin Dashboard', icon: 'dashboard' }],
  },
  {
    label: 'Hiring Pipeline',
    items: [
      { id: 'clients', label: 'Client Management', icon: 'clients' },
      { id: 'requirements', label: 'Requirements', icon: 'requirements' },
      { id: 'candidates', label: 'Candidate Database', icon: 'candidates' },
      { id: 'screening', label: 'Technical Screening', icon: 'screening' },
      { id: 'matching', label: 'Candidate Matching', icon: 'matching' },
      { id: 'submissions', label: 'Client Submissions', icon: 'submissions' },
      { id: 'interviews', label: 'Interview Management', icon: 'interviews' },
    ],
  },
  {
    label: 'Operations & Finance',
    items: [
      { id: 'placements', label: 'Placement Management', icon: 'placements' },
      { id: 'contracts', label: 'Contract Management', icon: 'contracts' },
      { id: 'finance', label: 'Finance Dashboard', icon: 'finance' },
      { id: 'vendors', label: 'Vendors & Partners', icon: 'vendors' },
      { id: 'settings', label: 'Admin Settings', icon: 'settings' },
    ],
  },
]

const ALL_NAV_LABELS = NAV_SECTIONS.flatMap((s) => s.items).reduce((acc, item) => {
  acc[item.id] = item.label
  return acc
}, {})

export function AdminLayout({ activeModule, onNavigate, onOpenPublicPortal, onSwitchPortal, children }) {
  const { logout } = useAdminAuth()
  const { data, markAllNotificationsRead } = useAdminData()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  const unreadCount = data.notifications.filter((n) => !n.read).length
  const awaitingScreeningCount = data.candidates.filter(
    (c) => c.status === 'Awaiting Screening',
  ).length

  const handleSelect = (id) => {
    onNavigate(id)
    setSidebarOpen(false)
  }

  return (
    <div className="admin-shell">
      <div
        className={`admin-sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-brand">
          <div className="admin-brand-group">
            <span className="admin-brand-mark">C2H</span>
            <div>
              <div className="admin-brand-title">{data.settings.portalName}</div>
              <div className="admin-brand-sub">Internal Recruitment Portal</div>
            </div>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {NAV_SECTIONS.map((section) => (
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
                    {item.id === 'screening' && awaitingScreeningCount > 0 && (
                      <span className="admin-nav-badge">{awaitingScreeningCount}</span>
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
            onClick={() => onSwitchPortal?.('organisation')}
          >
            <span className="admin-nav-item-left">
              <Icon name="clients" size={16} />
              <span>Organisation Portal</span>
            </span>
          </button>
          <button
            type="button"
            className="admin-nav-item"
            onClick={onOpenPublicPortal}
          >
            <span className="admin-nav-item-left">
              <Icon name="upload" size={16} />
              <span>Resume Upload Portal</span>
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
              {ALL_NAV_LABELS[activeModule] || 'Admin Dashboard'}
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
