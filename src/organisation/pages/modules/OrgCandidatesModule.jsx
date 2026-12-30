import { useState } from 'react'
import { Badge, Drawer, Modal, PageHeader, statusTone } from '../../../admin/components/AdminUI'
import { useAdminData } from '../../../admin/context/AdminDataContext'
import { formatDate, formatINR, generateId } from '../../../admin/utils/formatters'
import { useOrgAuth } from '../../context/OrgAuthContext'

export function OrgCandidatesModule({ onNavigate }) {
  const { user } = useOrgAuth()
  const { data, updateCollection, notify } = useAdminData()
  const [reqFilter, setReqFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [drawerSub, setDrawerSub] = useState(null)
  const [requestMoreOpen, setRequestMoreOpen] = useState(false)
  const [requestMoreForm, setRequestMoreForm] = useState({
    requirementId: '',
    notes: '',
  })

  const orgClient = data.clients.find((c) => c.id === user?.clientId)
  const access = orgClient?.portalAccess || {
    viewSubmissions: true,
    scheduleInterviews: true,
    downloadResumes: false,
    viewRates: false,
  }

  const myReqs = data.requirements.filter((r) => r.clientId === user?.clientId)
  const mySubs = data.submissions.filter((s) => s.clientId === user?.clientId)

  const filtered = mySubs.filter((s) => {
    const matchReq = reqFilter === 'All' || s.requirementId === reqFilter
    const matchStatus = statusFilter === 'All' || s.status === statusFilter
    return matchReq && matchStatus
  })

  const handleRequestInterview = (sub) => {
    if (!access.scheduleInterviews) {
      notify('Interview scheduling is disabled for your organisation by Admin.', 'info')
      return
    }
    const cand = data.candidates.find((c) => c.id === sub.candidateId)
    updateCollection(
      'submissions',
      (list) =>
        list.map((s) =>
          s.id === sub.id ? { ...s, status: 'Interview Requested' } : s,
        ),
      'Client Requested Interview',
      `${orgClient?.name || user?.clientName} requested an interview with ${cand?.fullName || sub.candidateId} (${sub.requirementId}).`,
      'Marked as Interview Requested. Redirecting to Interviews...',
      `Interview requested: ${cand?.fullName || sub.candidateId}`,
    )
    onNavigate('interviews')
  }

  const handleRequestMore = (e) => {
    e.preventDefault()
    const req = myReqs.find((r) => r.id === requestMoreForm.requirementId)
    updateCollection(
      'notifications',
      (list) => [
        {
          id: generateId('NOT'),
          title: `Request More Candidates (${req?.id || 'All'})`,
          detail: `${orgClient?.name || user?.clientName} requested more candidates${req ? ` for ${req.title}` : ''}. ${requestMoreForm.notes}`,
          read: false,
          time: 'Just now',
        },
        ...list,
      ],
      'Request More Candidates',
      `${orgClient?.name || user?.clientName} requested additional candidates for ${req?.title || 'active roles'}. Note: ${requestMoreForm.notes || 'None'}`,
      'Request sent to TalentBridge to source more candidates.',
    )
    setRequestMoreOpen(false)
    setRequestMoreForm({ requirementId: '', notes: '' })
  }

  if (!access.viewSubmissions) {
    return (
      <>
        <PageHeader
          title="Step 8 — Review Recommended Candidates"
          subtitle="Candidate submission viewing is currently restricted by your TalentBridge administrator."
        />
        <div className="adm-card">
          <div className="adm-empty">
            Your organisation currently has <strong>viewSubmissions</strong> turned off in Admin Portal Access. Please contact your account manager ({orgClient?.accountManager || 'TalentBridge'}).
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Step 8 — Review Recommended Candidates"
        subtitle="Inspect TalentBridge-screened candidates submitted for your requirements, request interviews, or ask for more profiles."
        actions={
          <button
            type="button"
            className="adm-btn org-btn-primary"
            onClick={() => {
              setRequestMoreForm({ requirementId: myReqs[0]?.id || '', notes: '' })
              setRequestMoreOpen(true)
            }}
          >
            + Request More Candidates
          </button>
        }
      />

      <div className="org-info-banner">
        <span>
          Showing profiles screened & recommended by TalentBridge (Steps 5–7).
          {!access.viewRates && ' Compensation rates are hidden by Admin policy.'}
        </span>
        <div className="adm-chip-row">
          <Badge tone={access.scheduleInterviews ? 'success' : 'neutral'}>
            Interviews: {access.scheduleInterviews ? 'Enabled' : 'Disabled'}
          </Badge>
          <Badge tone={access.downloadResumes ? 'success' : 'neutral'}>
            Resumes: {access.downloadResumes ? 'Enabled' : 'View Only'}
          </Badge>
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-toolbar">
          <select
            className="adm-select"
            value={reqFilter}
            onChange={(e) => setReqFilter(e.target.value)}
          >
            <option value="All">All Requirements</option>
            {myReqs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} — {r.title}
              </option>
            ))}
          </select>
          <select
            className="adm-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Submitted">Submitted</option>
            <option value="Interview Requested">Interview Requested</option>
            <option value="Hold">Hold</option>
            <option value="Selected">Selected</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Requirement</th>
                <th>Skills & Experience</th>
                <th>Screening Score</th>
                <th>Submitted On</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="adm-empty">
                      No recommended candidates have been submitted for your requirements yet.
                      <div className="adm-cell-sub" style={{ marginTop: 6 }}>
                        Once TalentBridge approves screening and submits profiles in Admin Portal, they appear here automatically.
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((sub) => {
                  const cand = data.candidates.find((c) => c.id === sub.candidateId)
                  const req = data.requirements.find((r) => r.id === sub.requirementId)
                  const scr = data.screenings.find(
                    (sc) => sc.candidateId === sub.candidateId && sc.status === 'Completed',
                  )
                  return (
                    <tr key={sub.id}>
                      <td>
                        <div className="adm-cell-primary">{cand?.fullName || sub.candidateId}</div>
                        <div className="adm-cell-sub">
                          {cand?.currentRole || 'Role not specified'} · {cand?.location || '—'}
                        </div>
                      </td>
                      <td>
                        <div>{req?.title || sub.requirementId}</div>
                        <div className="adm-cell-sub">{sub.id}</div>
                      </td>
                      <td style={{ maxWidth: 230 }}>
                        <div className="adm-chip-row">
                          {(cand?.skills || []).slice(0, 4).map((skill) => (
                            <Badge key={skill} tone="neutral">{skill}</Badge>
                          ))}
                        </div>
                        <div className="adm-cell-sub" style={{ marginTop: 4 }}>
                          {cand?.experienceYears || 0} yrs · {cand?.availability || 'Immediate'}
                          {access.viewRates && cand?.expectedMonthlyRate
                            ? ` · ${formatINR(cand.expectedMonthlyRate)}/mo`
                            : ''}
                        </div>
                      </td>
                      <td>
                        {scr ? (
                          <div>
                            <Badge tone="success">{scr.decision || 'Screened'}</Badge>
                            <div className="adm-cell-sub" style={{ marginTop: 3 }}>
                              Tech {scr.technicalScore}/100 · Comm {scr.communicationScore}/100
                            </div>
                          </div>
                        ) : (
                          <Badge tone="info">Submitted by Admin</Badge>
                        )}
                      </td>
                      <td>
                        <div>{formatDate(sub.submittedAt)}</div>
                        <div className="adm-cell-sub">by {sub.submittedBy}</div>
                      </td>
                      <td>
                        <Badge tone={statusTone(sub.status)}>{sub.status}</Badge>
                      </td>
                      <td>
                        <div className="adm-actions-row">
                          <button
                            type="button"
                            className="adm-btn adm-btn-secondary adm-btn-sm"
                            onClick={() => setDrawerSub(sub)}
                          >
                            View Profile
                          </button>
                          {sub.status !== 'Selected' && sub.status !== 'Rejected' && (
                            <button
                              type="button"
                              className="adm-btn org-btn-primary adm-btn-sm"
                              onClick={() => handleRequestInterview(sub)}
                            >
                              Schedule Interview
                            </button>
                          )}
                          <button
                            type="button"
                            className="adm-btn adm-btn-ghost adm-btn-sm"
                            onClick={() => onNavigate('feedback')}
                          >
                            Decision
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {drawerSub && (() => {
        const cand = data.candidates.find((c) => c.id === drawerSub.candidateId)
        const req = data.requirements.find((r) => r.id === drawerSub.requirementId)
        const scr = data.screenings.find(
          (sc) => sc.candidateId === drawerSub.candidateId && sc.status === 'Completed',
        )
        return (
          <Drawer
            title={cand?.fullName || drawerSub.candidateId}
            onClose={() => setDrawerSub(null)}
            footer={
              <>
                <button
                  type="button"
                  className="adm-btn adm-btn-secondary"
                  onClick={() => setDrawerSub(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="adm-btn org-btn-primary"
                  onClick={() => {
                    const current = drawerSub
                    setDrawerSub(null)
                    handleRequestInterview(current)
                  }}
                >
                  Schedule Client Interview
                </button>
              </>
            }
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{cand?.currentRole}</div>
                <div className="adm-card-sub">
                  {req?.title} ({req?.id})
                </div>
              </div>
              <Badge tone={statusTone(drawerSub.status)}>{drawerSub.status}</Badge>
            </div>

            <div className="adm-card" style={{ padding: 14 }}>
              <div className="adm-form-grid">
                <div>
                  <div className="adm-cell-sub">Experience</div>
                  <div className="adm-cell-primary">{cand?.experienceYears || 0} years</div>
                </div>
                <div>
                  <div className="adm-cell-sub">Location</div>
                  <div className="adm-cell-primary">{cand?.location || '—'}</div>
                </div>
                <div>
                  <div className="adm-cell-sub">Availability / Notice</div>
                  <div className="adm-cell-primary">
                    {cand?.noticePeriodDays === 0 ? 'Immediate' : `${cand?.noticePeriodDays || 0} days`}
                  </div>
                </div>
                {access.viewRates && (
                  <div>
                    <div className="adm-cell-sub">Expected Rate</div>
                    <div className="adm-cell-primary">
                      {cand?.expectedMonthlyRate ? `${formatINR(cand.expectedMonthlyRate)}/mo` : '—'}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="adm-form-label" style={{ marginBottom: 6 }}>Skills</div>
              <div className="adm-chip-row">
                {(cand?.skills || []).length === 0 ? (
                  <span className="adm-card-sub">No skills listed yet</span>
                ) : (
                  cand.skills.map((skill) => (
                    <Badge key={skill} tone="info">{skill}</Badge>
                  ))
                )}
              </div>
            </div>

            {scr && (
              <div className="adm-card" style={{ padding: 14 }}>
                <div className="adm-card-title" style={{ marginBottom: 8 }}>
                  TalentBridge Screening Summary
                </div>
                <div className="adm-form-grid">
                  <div>
                    <div className="adm-cell-sub">Technical Score</div>
                    <div className="adm-cell-primary">{scr.technicalScore}/100</div>
                  </div>
                  <div>
                    <div className="adm-cell-sub">Communication</div>
                    <div className="adm-cell-primary">{scr.communicationScore}/100</div>
                  </div>
                </div>
                {scr.strengths && (
                  <div style={{ marginTop: 10, fontSize: 12.5 }}>
                    <strong>Strengths:</strong> {scr.strengths}
                  </div>
                )}
              </div>
            )}

            <div>
              <div className="adm-form-label" style={{ marginBottom: 6 }}>Authorised Resume</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <Badge tone="info">{drawerSub.resumeAttached || cand?.resumeFileName || 'Not attached'}</Badge>
                {access.downloadResumes ? (
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary adm-btn-sm"
                    onClick={() => notify(`Demo download triggered for ${drawerSub.resumeAttached}.`, 'info')}
                  >
                    Download Resume
                  </button>
                ) : (
                  <span className="adm-cell-sub">Download disabled by Admin</span>
                )}
              </div>
            </div>

            <div>
              <div className="adm-form-label" style={{ marginBottom: 4 }}>Current Feedback</div>
              <div className="adm-card-sub">{drawerSub.clientFeedback || 'No feedback submitted yet.'}</div>
            </div>
          </Drawer>
        )
      })()}

      {requestMoreOpen && (
        <Modal
          title="Request More Candidates from TalentBridge"
          onClose={() => setRequestMoreOpen(false)}
          footer={
            <>
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setRequestMoreOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" form="org-more-form" className="adm-btn org-btn-primary">
                Send Request
              </button>
            </>
          }
        >
          <form
            id="org-more-form"
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={handleRequestMore}
          >
            <div className="adm-form-field">
              <label className="adm-form-label">Requirement</label>
              <select
                className="adm-select"
                value={requestMoreForm.requirementId}
                onChange={(e) =>
                  setRequestMoreForm({ ...requestMoreForm, requirementId: e.target.value })
                }
              >
                {myReqs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} — {r.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Additional Guidance for Recruiters</label>
              <textarea
                className="adm-textarea"
                required
                placeholder="e.g., Need candidates with stronger AWS experience or shorter notice period (< 15 days)."
                value={requestMoreForm.notes}
                onChange={(e) =>
                  setRequestMoreForm({ ...requestMoreForm, notes: e.target.value })
                }
              />
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
