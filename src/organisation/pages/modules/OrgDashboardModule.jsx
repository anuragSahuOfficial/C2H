import { Badge, PageHeader, StatCard, statusTone } from '../../../admin/components/AdminUI'
import { useAdminData } from '../../../admin/context/AdminDataContext'
import { formatDate, formatDateTime } from '../../../admin/utils/formatters'
import { useOrgAuth } from '../../context/OrgAuthContext'

export function OrgDashboardModule({ onNavigate }) {
  const { user } = useOrgAuth()
  const { data } = useAdminData()

  const clientId = user?.clientId
  const orgClient = data.clients.find((c) => c.id === clientId)
  const myReqs = data.requirements.filter((r) => r.clientId === clientId)
  const myReqIds = new Set(myReqs.map((r) => r.id))
  const mySubs = data.submissions.filter((s) => s.clientId === clientId)
  const myInterviews = data.interviews.filter(
    (i) => myReqIds.has(i.requirementId) && i.type === 'Client Interview',
  )
  const myPlacements = data.placements.filter((p) => p.clientId === clientId)
  const myContracts = data.contracts.filter((c) => c.clientId === clientId)

  const activeReqs = myReqs.filter((r) => r.status === 'Active')
  const pendingApprovalReqs = myReqs.filter((r) => !r.approved && r.status === 'Active')
  const awaitingReviewSubs = mySubs.filter((s) => s.status === 'Submitted' || s.status === 'Hold')
  const scheduledInterviews = myInterviews.filter((i) => i.status === 'Scheduled')
  const completedInterviews = myInterviews.filter((i) => i.status === 'Completed')
  const selectedSubs = mySubs.filter((s) => s.status === 'Selected')
  const pendingConfirmPlacements = myPlacements.filter((p) => !p.clientConfirmed)
  const confirmedPlacements = myPlacements.filter((p) => p.clientConfirmed)

  const steps = [
    {
      num: '1',
      title: 'Submit Contract Requirement',
      count: activeReqs.length,
      sub: `${pendingApprovalReqs.length} awaiting approval`,
      module: 'requirements',
    },
    {
      num: '8',
      title: 'Review Recommended',
      count: awaitingReviewSubs.length,
      sub: `${mySubs.length} total submitted`,
      module: 'candidates',
    },
    {
      num: '9',
      title: 'Schedule Client Interview',
      count: scheduledInterviews.length,
      sub: `${myInterviews.length} total scheduled`,
      module: 'interviews',
    },
    {
      num: '10',
      title: 'Provide Feedback',
      count: completedInterviews.length,
      sub: 'Reviews & notes',
      module: 'feedback',
    },
    {
      num: '11',
      title: 'Select Candidate?',
      count: selectedSubs.length,
      sub: `${awaitingReviewSubs.length} open decisions`,
      module: 'feedback',
    },
    {
      num: '12',
      title: 'Confirm Engagement (C2H)',
      count: confirmedPlacements.length,
      sub: `${pendingConfirmPlacements.length} pending confirm`,
      module: 'engagements',
    },
  ]

  return (
    <>
      <PageHeader
        title={`Welcome, ${orgClient?.name || user?.clientName}`}
        subtitle="Track your contract requirements, TalentBridge-recommended candidates, client interviews, selections, and C2H engagements."
        actions={
          <>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              onClick={() => onNavigate('candidates')}
            >
              Review Candidates
            </button>
            <button
              type="button"
              className="adm-btn org-btn-primary"
              onClick={() => onNavigate('requirements')}
            >
              + Submit Requirement
            </button>
          </>
        }
      />

      <div className="adm-card">
        <div className="adm-card-head">
          <div>
            <div className="adm-card-title">Client / Organisation Hiring Workflow</div>
            <div className="adm-card-sub">
              Click any step below to jump straight to that stage of your C2H pipeline.
            </div>
          </div>
          {orgClient && (
            <Badge tone={orgClient.verified ? 'success' : 'warning'}>
              {orgClient.verified ? 'Verified Client' : 'Verification Pending'}
            </Badge>
          )}
        </div>
        <div className="org-workflow-strip">
          {steps.map((step) => (
            <button
              key={step.num}
              type="button"
              className="org-step-card"
              onClick={() => onNavigate(step.module)}
            >
              <div className="org-step-head">
                <span className="org-step-num">{step.num}</span>
                <span className="org-step-count">{step.count}</span>
              </div>
              <div className="org-step-title">{step.title}</div>
              <div className="org-step-sub">{step.sub}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="adm-grid-kpi">
        <StatCard
          label="Active Requirements"
          value={activeReqs.length}
          hint={`${pendingApprovalReqs.length} pending TalentBridge review`}
          tone="accent"
          onClick={() => onNavigate('requirements')}
        />
        <StatCard
          label="Recommended Candidates"
          value={mySubs.length}
          hint={`${awaitingReviewSubs.length} waiting for your review`}
          tone="warning"
          onClick={() => onNavigate('candidates')}
        />
        <StatCard
          label="Client Interviews"
          value={scheduledInterviews.length}
          hint={`${completedInterviews.length} completed`}
          onClick={() => onNavigate('interviews')}
        />
        <StatCard
          label="Selected Candidates"
          value={selectedSubs.length}
          hint={`${pendingConfirmPlacements.length} awaiting C2H confirmation`}
          tone="success"
          onClick={() => onNavigate('engagements')}
        />
        <StatCard
          label="Active C2H Contracts"
          value={myContracts.filter((c) => c.status === 'Active').length}
          hint={`Account Manager: ${orgClient?.accountManager || 'TalentBridge'}`}
          onClick={() => onNavigate('engagements')}
        />
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <div className="adm-card-title">Recent Requirements</div>
              <div className="adm-card-sub">Step 1 mandates sent to TalentBridge</div>
            </div>
            <button
              type="button"
              className="adm-btn-link"
              onClick={() => onNavigate('requirements')}
            >
              View all →
            </button>
          </div>
          {myReqs.length === 0 ? (
            <div className="adm-empty">
              No requirements submitted yet. Click &ldquo;+ Submit Requirement&rdquo; to begin.
            </div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Model</th>
                    <th>TalentBridge</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myReqs.slice(0, 5).map((req) => (
                    <tr key={req.id}>
                      <td>
                        <div className="adm-cell-primary">{req.title}</div>
                        <div className="adm-cell-sub">
                          {req.id} · {req.location} · {req.vacancies} opening{req.vacancies > 1 ? 's' : ''}
                        </div>
                      </td>
                      <td>
                        <Badge tone="purple">{req.commercialModel}</Badge>
                      </td>
                      <td>
                        <Badge tone={req.approved ? 'success' : 'warning'}>
                          {req.approved ? 'Approved' : 'Pending Review'}
                        </Badge>
                      </td>
                      <td>
                        <Badge tone={statusTone(req.status)}>{req.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <div className="adm-card-title">Upcoming Client Interviews</div>
              <div className="adm-card-sub">Step 9 scheduled sessions</div>
            </div>
            <button
              type="button"
              className="adm-btn-link"
              onClick={() => onNavigate('interviews')}
            >
              Open schedule →
            </button>
          </div>
          {scheduledInterviews.length === 0 ? (
            <div className="adm-empty">
              No upcoming client interviews scheduled yet.
              <div className="adm-cell-sub" style={{ marginTop: 6 }}>
                Review recommended candidates from TalentBridge to schedule interviews.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {scheduledInterviews.slice(0, 5).map((intv) => {
                const cand = data.candidates.find((c) => c.id === intv.candidateId)
                const req = data.requirements.find((r) => r.id === intv.requirementId)
                return (
                  <div
                    key={intv.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--border-default)',
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <div>
                      <div className="adm-cell-primary">{cand?.fullName || intv.candidateId}</div>
                      <div className="adm-cell-sub">
                        {req?.title || intv.requirementId} · {intv.mode}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>
                        {formatDateTime(intv.scheduledAt)}
                      </div>
                      <Badge tone={statusTone(intv.status)}>{intv.status}</Badge>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {myPlacements.length > 0 && (
        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <div className="adm-card-title">C2H Engagements Summary</div>
              <div className="adm-card-sub">Step 12 confirmed and pending engagements</div>
            </div>
            <button
              type="button"
              className="adm-btn-link"
              onClick={() => onNavigate('engagements')}
            >
              Manage engagements →
            </button>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Requirement</th>
                  <th>Start Date</th>
                  <th>Client Confirmation</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myPlacements.map((plc) => {
                  const cand = data.candidates.find((c) => c.id === plc.candidateId)
                  const req = data.requirements.find((r) => r.id === plc.requirementId)
                  return (
                    <tr key={plc.id}>
                      <td className="adm-cell-primary">{cand?.fullName || plc.candidateId}</td>
                      <td>{req?.title || plc.requirementId}</td>
                      <td>{formatDate(plc.startDate)}</td>
                      <td>
                        <Badge tone={plc.clientConfirmed ? 'success' : 'warning'}>
                          {plc.clientConfirmed ? 'Confirmed' : 'Action Required'}
                        </Badge>
                      </td>
                      <td>
                        <Badge tone={statusTone(plc.placementStatus)}>{plc.placementStatus}</Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
