import { useState } from 'react'
import { Badge, PageHeader, StatCard, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { daysUntil, formatDate, formatINRCompact } from '../../utils/formatters'
import { findDuplicateCandidates } from '../../utils/matchingEngine'
import {
  getCandidateRoleBucket,
  getCandidateSubCategory,
  ROLE_CARD_TONES,
  ROLE_LABELS,
  ROLE_SUBCATEGORIES,
} from '../../utils/roleBuckets'

export function DashboardModule({ onNavigate }) {
  const { data, syncResumesFromS3, isSyncingS3 } = useAdminData()
  const [selectedRole, setSelectedRole] = useState(null)

  const totalClients = data.clients.length
  const activeClients = data.clients.filter((c) => c.status === 'Active').length
  const totalCandidates = data.candidates.length
  const activeRequirements = data.requirements.filter((r) => r.status === 'Active').length
  const awaitingScreening = data.candidates.filter(
    (c) => c.status === 'Awaiting Screening',
  ).length
  const screeningsCompleted = data.screenings.filter((s) => s.status === 'Completed').length
  const recommendedCount = data.screenings.filter((s) => s.decision === 'Recommended').length
  const profilesSubmitted = data.submissions.length
  const clientInterviewsScheduled = data.interviews.filter(
    (i) => i.type === 'Client Interview' && i.status === 'Scheduled',
  ).length
  const candidatesSelected = data.submissions.filter((s) => s.status === 'Selected').length
  const activeContracts = data.contracts.filter((c) => c.status === 'Active')
  const activePlacements = data.placements.filter(
    (p) =>
      p.placementStatus === 'Active' ||
      p.placementStatus === 'Offer Accepted' ||
      p.placementStatus === 'Confirmed',
  ).length

  const alertWindow = data.settings.notifications?.contractExpiryAlertDays || 30
  const expiringSoonContracts = activeContracts.filter((c) => {
    const d = daysUntil(c.endDate)
    return d !== null && d >= 0 && d <= alertWindow
  })

  // Financial KPIs (aligned with FinanceModule calculations)
  const pendingInvoices = data.invoices.filter((i) => i.status !== 'Paid')
  const overdueInvoicesCount = data.invoices.filter((i) => i.status === 'Overdue').length
  const pendingInvoicesAmount = pendingInvoices.reduce(
    (sum, i) => sum + (Number(i.amount) || 0),
    0,
  )

  const recentInvoices = data.invoices.filter((i) => {
    const d = daysUntil(i.issueDate)
    return d !== null && d >= -30 && d <= 0
  })
  const activeContractBilling = activeContracts.reduce(
    (sum, c) => sum + (Number(c.clientBillingRate) || 0),
    0,
  )
  const activeContractComp = activeContracts.reduce(
    (sum, c) => sum + (Number(c.candidateCompensation) || 0),
    0,
  )
  const monthlyRevenue = recentInvoices.reduce((sum, i) => sum + (Number(i.amount) || 0), 0)
  const totalRevenue = data.invoices.reduce((sum, i) => sum + (Number(i.amount) || 0), 0)

  const placementCommission = data.invoices
    .filter((i) => i.category === 'Placement Commission')
    .reduce((sum, i) => sum + (Number(i.amount) || 0), 0)

  const managedStaffingMargin = activeContractBilling - activeContractComp
  const managedStaffingMarginPct =
    activeContractBilling > 0
      ? Math.round((managedStaffingMargin / activeContractBilling) * 100)
      : 0

  const vendorPayable = data.vendors.reduce(
    (sum, v) => sum + (Number(v.payableAmount) || 0),
    0,
  )
  const vendorPaidOut = data.vendors.reduce(
    (sum, v) =>
      sum + (v.payoutHistory || []).reduce((ps, p) => ps + (Number(p.amount) || 0), 0),
    0,
  )

  const roleCounts = {
    data: 0,
    devops: 0,
    developer: 0,
  }

  const subCategoryCounts = {}

  data.candidates.forEach((candidate) => {
    const bucket = getCandidateRoleBucket(candidate)
    roleCounts[bucket] += 1
    const subId = getCandidateSubCategory(candidate, bucket)
    subCategoryCounts[subId] = (subCategoryCounts[subId] || 0) + 1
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
        {['data', 'devops', 'developer'].map((key) => {
          const isSelected = selectedRole === key
          const toggleRole = () => setSelectedRole((prev) => (prev === key ? null : key))
          return (
            <div
              key={key}
              className={`adm-stat-card adm-role-card adm-stat-${ROLE_CARD_TONES[key]} clickable ${isSelected ? 'active' : ''}`}
              onClick={toggleRole}
              role="button"
              tabIndex={0}
              aria-expanded={isSelected}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  toggleRole()
                }
              }}
            >
              <div className="adm-role-card-name">{ROLE_LABELS[key]}</div>
              <div className="adm-role-card-count">{roleCounts[key]}</div>
            </div>
          )
        })}
      </div>

      {selectedRole && (
        <div className="adm-subcat-panel">
          <div className="adm-card-head" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="adm-card-title">{ROLE_LABELS[selectedRole]} Categories</h2>
              <p className="adm-card-sub">
                Select a category to view matching {ROLE_LABELS[selectedRole].toLowerCase()} candidates ({roleCounts[selectedRole]} total)
              </p>
            </div>
            <div className="adm-actions-row">
              <button
                type="button"
                className="adm-btn adm-btn-secondary adm-btn-sm"
                onClick={() => onNavigate('candidates', { role: selectedRole, category: 'All' })}
              >
                View all {ROLE_LABELS[selectedRole]} ({roleCounts[selectedRole]}) →
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-ghost adm-btn-sm"
                onClick={() => setSelectedRole(null)}
                aria-label="Close categories"
              >
                Close
              </button>
            </div>
          </div>

          <div className="adm-subcat-grid">
            {(ROLE_SUBCATEGORIES[selectedRole] || []).map((cat) => {
              const count = subCategoryCounts[cat.id] || 0
              return (
                <button
                  key={cat.id}
                  type="button"
                  className="adm-subcat-card"
                  onClick={() => onNavigate('candidates', { role: selectedRole, category: cat.id })}
                >
                  <div className="adm-subcat-top">
                    <span className="adm-subcat-name">{cat.label}</span>
                    <span className="adm-subcat-count">{count}</span>
                  </div>
                  <div className="adm-subcat-desc">{cat.description}</div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <hr className="adm-section-divider" />

      {/* Clients, Pipeline & Placements KPIs */}
      <div className="adm-grid-4">
        <StatCard
          label="Total Clients"
          value={totalClients}
          hint={`${activeClients} active client(s)`}
          tone="accent"
          onClick={() => onNavigate('clients')}
        />
        <StatCard
          label="Active Clients"
          value={activeClients}
          hint={`of ${totalClients} onboarded`}
          tone="success"
          onClick={() => onNavigate('clients')}
        />
        <StatCard
          label="Total Registered Candidates"
          value={totalCandidates}
          hint={`${awaitingScreening} awaiting screening`}
          tone="accent"
          onClick={() => onNavigate('candidates')}
        />
        <StatCard
          label="Active Requirements"
          value={activeRequirements}
          hint={`of ${data.requirements.length} total mandates`}
          onClick={() => onNavigate('requirements')}
        />
        <StatCard
          label="Candidates Awaiting Screening"
          value={awaitingScreening}
          hint="Pending internal evaluation"
          tone={awaitingScreening > 0 ? 'warning' : ''}
          onClick={() => onNavigate('screening')}
        />
        <StatCard
          label="Screenings Completed"
          value={screeningsCompleted}
          hint={`${recommendedCount} recommended`}
          onClick={() => onNavigate('screening')}
        />
        <StatCard
          label="Candidates Recommended"
          value={recommendedCount}
          hint="Cleared for client submission"
          tone="success"
          onClick={() => onNavigate('matching')}
        />
        <StatCard
          label="Profiles Submitted to Clients"
          value={profilesSubmitted}
          hint={`${candidatesSelected} selected`}
          onClick={() => onNavigate('submissions')}
        />
        <StatCard
          label="Client Interviews Scheduled"
          value={clientInterviewsScheduled}
          hint="Upcoming client rounds"
          onClick={() => onNavigate('interviews')}
        />
        <StatCard
          label="Candidates Selected"
          value={candidatesSelected}
          hint="Approved by clients"
          tone="success"
          onClick={() => onNavigate('submissions')}
        />
        <StatCard
          label="Active Contractual Placements"
          value={activePlacements}
          hint={`of ${data.placements.length} placement(s)`}
          tone="success"
          onClick={() => onNavigate('placements')}
        />
        <StatCard
          label="Contracts Expiring Soon"
          value={expiringSoonContracts.length}
          hint={`Within ${alertWindow} days`}
          tone={expiringSoonContracts.length > 0 ? 'danger' : ''}
          onClick={() => onNavigate('contracts')}
        />
      </div>

      <hr className="adm-section-divider" />

      {/* Finance & Revenue KPIs */}
      <div className="adm-grid-5">
        <StatCard
          label="Pending Invoices"
          value={pendingInvoices.length}
          hint={`${formatINRCompact(pendingInvoicesAmount)} (${overdueInvoicesCount} overdue)`}
          tone={overdueInvoicesCount > 0 ? 'danger' : 'warning'}
          onClick={() => onNavigate('finance')}
        />
        <StatCard
          label="Monthly Revenue"
          value={formatINRCompact(monthlyRevenue)}
          hint={`Last 30d · Total billed ${formatINRCompact(totalRevenue)}`}
          tone="accent"
          onClick={() => onNavigate('finance')}
        />
        <StatCard
          label="Placement Commission"
          value={formatINRCompact(placementCommission)}
          hint="From commission invoices"
          tone="success"
          onClick={() => onNavigate('finance')}
        />
        <StatCard
          label="Managed Staffing Margin"
          value={formatINRCompact(managedStaffingMargin)}
          hint={`${managedStaffingMarginPct}% on ${formatINRCompact(activeContractBilling)} active billing`}
          tone="success"
          onClick={() => onNavigate('finance')}
        />
        <StatCard
          label="Vendor Payouts"
          value={formatINRCompact(vendorPayable)}
          hint={`Payable · ${formatINRCompact(vendorPaidOut)} paid out`}
          tone="warning"
          onClick={() => onNavigate('vendors')}
        />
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
          {recruiterStats.length === 0 ? (
            <div className="adm-empty">No recruiter activity recorded yet.</div>
          ) : (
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
          )}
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
