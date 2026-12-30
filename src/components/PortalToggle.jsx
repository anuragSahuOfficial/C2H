import './PortalToggle.css'

const PORTALS = [
  { id: 'upload', label: 'Candidate', title: 'Candidate / Job Seeker Portal' },
  { id: 'organisation', label: 'Organisation', title: 'Client / Organisation Portal' },
  { id: 'admin', label: 'Admin', title: 'TalentBridge Admin Portal' },
]

export function PortalToggle({ activePortal, onSwitch, compact = false }) {
  return (
    <div
      className={`portal-toggle ${compact ? 'portal-toggle-compact' : ''}`}
      role="group"
      aria-label="Switch portal role"
    >
      {PORTALS.map((portal) => {
        const isActive = activePortal === portal.id
        return (
          <button
            key={portal.id}
            type="button"
            className={`portal-toggle-btn ${isActive ? `active portal-${portal.id}` : ''}`}
            aria-pressed={isActive}
            title={portal.title}
            onClick={() => {
              if (!isActive) onSwitch(portal.id)
            }}
          >
            <span className={`portal-toggle-dot portal-dot-${portal.id}`} aria-hidden="true" />
            <span>{portal.label}</span>
          </button>
        )
      })}
    </div>
  )
}
