import { Badge, PageHeader, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { daysUntil, formatDate } from '../../utils/formatters'
import { findDuplicateCandidates } from '../../utils/matchingEngine'
import { getCandidateRoleBucket, ROLE_CARD_TONES, ROLE_LABELS } from '../../utils/roleBuckets'

export function DashboardModule({ onNavigate }) {
  const { data, syncResumesFromS3, isSyncingS3 } = useAdminData()

  const totalCandidates = data.candidates.length
  const screeningsCompleted = data.screenings.filter((s) => s.status === 'Completed').length
  const recommendedCount = data.screenings.filter((s) => s.decision === 'Recommended').length
  const profilesSubmitted = data.submissions.length
  const clientInterviewsScheduled = data.interviews.filter(
    (i) => i.type === 'Client Interview' && i.status === 'Scheduled',
  ).length
  const candidatesSelected = data.submissions.filter((s) => s.status === 'Selected').length
  const activeContracts = data.contracts.filter((c) => c.status === 'Active')
  const activePlacements = data.placements.filter(
    (p) => p.placementStatus === 'Active' || p.placementStatus === 'Offer Accepted',
  ).length

  const alertWindow = data.settings.notifications?.contractExpiryAlertDays || 30
  const expiringSoonContracts = activeContracts.filter((c) => {
    const d = daysUntil(c.endDate)
    return d !== null && d >= 0 && d <= alertWindow
  })

  const roleCounts = {
    data: 0,
    devops: 0,
    developer: 0,
  }

  data.candidates.forEach((candidate) => {
    const bucket = getCandidateRoleBucket(candidate)
    roleCounts[bucket] += 1
  })

  const duplicateInfo = findDuplicateCandidates(data.candidates)

  // Recruiter performance metrics
  const recruiterNames = Array.from(
    new Set([
      ...data.requirements.map((r) => r.assignedRecruiter),
      ...data.submissions.map((s) => s.submittedBy),
    ]),
  ).filter(Boolean)

  const recruiterStats = recruiterNames.map((name) => {
    const reqs = data.requirements.filter((r) => r.assignedRecruiter === name).length
    const subs = data.submissions.filter((s) => s.submittedBy === name)
    const selected = subs.filter((s) => s.status === 'Selected').length
    const interviews = subs.filter((s) => s.status === 'Interview Requested' || s.status === 'Selected').length
    const conv = subs.length > 0 ? Math.round((selected / subs.length) * 100) : 0
    return { name, reqs, submissions: subs.length, interviews, selected, conv }
  })

  const funnelSteps = [
    { label: 'Registered Candidates', count: totalCandidates, tone: '' },
    { label: 'Screenings Completed', count: screeningsCompleted, tone: '' },
    { label: 'Recommended', count: recommendedCount, tone: 'success' },
    { label: 'Submitted to Clients', count: profilesSubmitted, tone: 'warning' },
    { label: 'Client Interviews', count: clientInterviewsScheduled, tone: '' },
    { label: 'Selected / Placed', count: Math.max(candidatesSelected, activePlacements), tone: 'success' },
  ]
  const maxFunnel = Math.max(1, ...funnelSteps.map((f) => f.count))

  return (
    <>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Live operational, pipeline, contract, and financial overview across C2H recruitment."
        actions={
          <>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              disabled={isSyncingS3}
              onClick={() => syncResumesFromS3()}
            >
              {isSyncingS3 ? 'Syncing S3...' : 'Sync from S3'}
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              onClick={() => onNavigate('matching')}
            >
              Match Candidates
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-primary"
              onClick={() => onNavigate('requirements')}
            >
              + New Requirement
            </button>
          </>
        }
      />

      {(expiringSoonContracts.length > 0 || duplicateInfo.groups.length > 0) && (
        <div className="adm-inline-alert">
          <div>
            <strong>Action required:</strong>{' '}
            {expiringSoonContracts.length > 0 && (
              <span>{expiringSoonContracts.length} contract(s) expiring within {alertWindow} days. </span>
            )}
            {duplicateInfo.groups.length > 0 && (
              <span>{duplicateInfo.groups.length} duplicate candidate group(s) detected.</span>
            )}
          </div>
          <div className="adm-actions-row">
            {expiringSoonContracts.length > 0 && (
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => onNavigate('contracts')}
              >
                Review Contracts
              </button>
            )}
            {duplicateInfo.groups.length > 0 && (
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => onNavigate('candidates')}
              >
                Inspect Duplicates
              </button>
            )}
          </div>
        </div>
      )}

      {/* Role Category Boxes */}
      <div className="adm-grid-3">
        {['data', 'devops', 'developer'].map((key) => (
          <div
            key={key}
            className={`adm-stat-card adm-role-card adm-stat-${ROLE_CARD_TONES[key]} clickable`}
            onClick={() => onNavigate('candidates', key)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onNavigate('candidates', key)
              }
            }}
          >
            <div className="adm-role-card-name">{ROLE_LABELS[key]}</div>
            <div className="adm-role-card-count">{roleCounts[key]}</div>
          </div>
        ))}
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Recruitment Pipeline Funnel</h2>
              <p className="adm-card-sub">Live candidate progression across stages</p>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {funnelSteps.map((step) => (
              <div className="adm-bar-row" key={step.label}>
                <div className="adm-bar-head">
                  <span>{step.label}</span>
                  <strong>{step.count}</strong>
                </div>
                <div className="adm-bar-track">
                  <div
                    className={`adm-bar-fill ${step.tone}`}
                    style={{ width: `${Math.max(6, Math.round((step.count / maxFunnel) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Recruiter Performance</h2>
              <p className="adm-card-sub">Requirements, submissions, interviews & conversion</p>
            </div>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Recruiter</th>
                  <th>Reqs</th>
                  <th>Submitted</th>
                  <th>Interviews</th>
                  <th>Selected</th>
                  <th>Conv.</th>
                </tr>
              </thead>
              <tbody>
                {recruiterStats.map((r) => (
                  <tr key={r.name}>
                    <td className="adm-cell-primary">{r.name}</td>
                    <td>{r.reqs}</td>
                    <td>{r.submissions}</td>
                    <td>{r.interviews}</td>
                    <td>{r.selected}</td>
                    <td>
                      <Badge tone={r.conv >= 50 ? 'success' : r.conv > 0 ? 'info' : 'neutral'}>
                        {r.conv}%
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <h2 className="adm-card-title">Contracts Expiring Soon</h2>
            <button type="button" className="adm-btn-link" onClick={() => onNavigate('contracts')}>
              View all →
            </button>
          </div>
          {expiringSoonContracts.length === 0 ? (
            <div className="adm-empty">No contracts expiring within {alertWindow} days.</div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Contract</th>
                    <th>Candidate</th>
                    <th>Ends</th>
                    <th>Days Left</th>
                  </tr>
                </thead>
                <tbody>
                  {expiringSoonContracts.map((con) => {
                    const cand = data.candidates.find((c) => c.id === con.candidateId)
                    const left = daysUntil(con.endDate)
                    return (
                      <tr key={con.id}>
                        <td className="adm-cell-primary">{con.id}</td>
                        <td>{cand?.fullName || con.candidateId}</td>
                        <td>{formatDate(con.endDate)}</td>
                        <td>
                          <Badge tone={left <= 15 ? 'danger' : 'warning'}>{left}d left</Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <h2 className="adm-card-title">Recent Audit Activity</h2>
            <button type="button" className="adm-btn-link" onClick={() => onNavigate('settings')}>
              Audit logs →
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.auditLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingBottom: 10,
                  borderBottom: '1px solid var(--border-default)',
                  fontSize: 13,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {log.action}{' '}
                    <Badge tone={statusTone(log.action)}>{log.actor}</Badge>
                  </div>
                  <div className="adm-cell-sub">{log.details}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
