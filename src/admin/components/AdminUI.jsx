import { Icon } from './AdminIcons'

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="adm-page-header">
      <div>
        <h1 className="adm-page-title">{title}</h1>
        {subtitle && <p className="adm-page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="adm-page-actions">{actions}</div>}
    </div>
  )
}

export function StatCard({ label, value, hint, tone = '', onClick }) {
  return (
    <div
      className={`adm-stat-card ${tone ? `adm-stat-${tone}` : ''} ${onClick ? 'clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
    >
      <div className="adm-stat-top">
        <span className="adm-stat-label">{label}</span>
      </div>
      <div className="adm-stat-value">{value}</div>
      {hint && <div className="adm-stat-hint">{hint}</div>}
    </div>
  )
}

export function Badge({ children, tone = 'neutral' }) {
  return <span className={`adm-badge adm-badge-${tone}`}>{children}</span>
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="adm-tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          className={`adm-tab ${active === tab.id ? 'active' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

export function Modal({ title, children, footer, onClose, wide = false }) {
  return (
    <div
      className="adm-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={`adm-modal ${wide ? 'wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="adm-modal-head">
          <h2 className="adm-modal-title">{title}</h2>
          <button
            type="button"
            className="adm-btn adm-btn-ghost adm-btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="adm-modal-body">{children}</div>
        {footer && <div className="adm-modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Drawer({ title, children, footer, onClose }) {
  return (
    <div
      className="adm-overlay drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="adm-drawer" role="dialog" aria-modal="true" aria-label={title}>
        <div className="adm-modal-head">
          <h2 className="adm-modal-title">{title}</h2>
          <button
            type="button"
            className="adm-btn adm-btn-ghost adm-btn-sm"
            onClick={onClose}
            aria-label="Close panel"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="adm-modal-body">{children}</div>
        {footer && <div className="adm-modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Toast({ toast, onDismiss }) {
  if (!toast) return null
  return (
    <div className={`adm-toast ${toast.variant || 'success'}`} role="status">
      <span>{toast.message}</span>
      <button
        type="button"
        className="adm-btn adm-btn-ghost adm-btn-sm"
        onClick={onDismiss}
        aria-label="Dismiss"
        style={{ padding: 2 }}
      >
        <Icon name="x" size={14} />
      </button>
    </div>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function statusTone(status = '') {
  const s = String(status).toLowerCase()
  if (
    ['active', 'verified', 'recommended', 'approved', 'selected', 'placed', 'paid', 'completed', 'reconciled', 'signed'].some(
      (k) => s.includes(k),
    )
  ) {
    return 'success'
  }
  if (
    ['pending', 'scheduled', 'hold', 'awaiting', 'draft', 'paused', 'in progress', 'bgv'].some(
      (k) => s.includes(k),
    )
  ) {
    return 'warning'
  }
  if (
    ['overdue', 'rejected', 'not suitable', 'cancelled', 'expired', 'critical', 'inactive', 'closed'].some(
      (k) => s.includes(k),
    )
  ) {
    return 'danger'
  }
  if (['submitted', 'interview', 'offer', 'high'].some((k) => s.includes(k))) {
    return 'info'
  }
  return 'neutral'
}
