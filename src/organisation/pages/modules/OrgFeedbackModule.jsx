import { useState } from 'react'
import { Badge, Modal, PageHeader, statusTone } from '../../../admin/components/AdminUI'
import { useAdminData } from '../../../admin/context/AdminDataContext'
import { formatDate, generateId } from '../../../admin/utils/formatters'
import { useOrgAuth } from '../../context/OrgAuthContext'

function defaultStartDate() {
  return new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
}

export function OrgFeedbackModule({ onNavigate }) {
  const { user } = useOrgAuth()
  const { data, mutateData } = useAdminData()
  const [decisionSub, setDecisionSub] = useState(null)
  const [decisionForm, setDecisionForm] = useState(() => ({
    status: 'Selected',
    clientFeedback: '',
    rejectionReason: '',
    requestMore: true,
    startDate: defaultStartDate(),
  }))

  const orgClient = data.clients.find((c) => c.id === user?.clientId)
  const mySubs = data.submissions.filter((s) => s.clientId === user?.clientId)

  const openDecision = (sub, defaultStatus = 'Selected') => {
    setDecisionSub(sub)
    setDecisionForm({
      status: defaultStatus,
      clientFeedback: sub.clientFeedback === 'Awaiting client review.' ? '' : sub.clientFeedback || '',
      rejectionReason: sub.rejectionReason || '',
      requestMore: true,
      startDate: defaultStartDate(),
    })
  }

  const handleDecisionSave = (e) => {
    e.preventDefault()
    if (!decisionSub) return
    const cand = data.candidates.find((c) => c.id === decisionSub.candidateId)
    const req = data.requirements.find((r) => r.id === decisionSub.requirementId)

    mutateData(
      (prev) => {
        const nextSubs = prev.submissions.map((s) =>
          s.id === decisionSub.id
            ? {
                ...s,
                status: decisionForm.status,
                clientFeedback: decisionForm.clientFeedback,
                rejectionReason:
                  decisionForm.status === 'Rejected' ? decisionForm.rejectionReason : '',
              }
            : s,
        )

        let nextCandidates = prev.candidates
        let nextPlacements = prev.placements

        if (decisionForm.status === 'Selected') {
          nextCandidates = prev.candidates.map((c) =>
            c.id === decisionSub.candidateId ? { ...c, status: 'Selected' } : c,
          )
          const existingPlacement = prev.placements.find(
            (p) =>
              p.candidateId === decisionSub.candidateId &&
              p.requirementId === decisionSub.requirementId,
          )
          if (!existingPlacement) {
            const gDays = 60
            const gEnd = new Date(
              new Date(decisionForm.startDate).getTime() + gDays * 86400000,
            )
              .toISOString()
              .split('T')[0]
            nextPlacements = [
              {
                id: generateId('PLC'),
                candidateId: decisionSub.candidateId,
                clientId: decisionSub.clientId,
                requirementId: decisionSub.requirementId,
                commercialModel: req?.commercialModel || 'C2H',
                offeredRate: cand?.expectedMonthlyRate || req?.compMin || 0,
                billingRate: req?.billingRate || 0,
                startDate: decisionForm.startDate,
                joiningConfirmed: false,
                clientConfirmed: false,
                onboardingStatus: 'Offer Extended',
                placementStatus: 'Offer Extended',
                guaranteeDays: gDays,
                guaranteeEndDate: gEnd,
                replacementStatus: 'None',
              },
              ...prev.placements,
            ]
          }
        }

        let nextNotifications = prev.notifications
        if (decisionForm.status === 'Rejected' && decisionForm.requestMore) {
          nextNotifications = [
            {
              id: generateId('NOT'),
              title: `Candidate rejected — more profiles requested (${req?.id || decisionSub.requirementId})`,
              detail: `${orgClient?.name || user?.clientName} did not select ${cand?.fullName || decisionSub.candidateId} (${decisionForm.rejectionReason}) and requested more candidates.`,
              read: false,
              time: 'Just now',
            },
            ...prev.notifications,
          ].slice(0, 30)
        }

        return {
          ...prev,
          submissions: nextSubs,
          candidates: nextCandidates,
          placements: nextPlacements,
          notifications: nextNotifications,
        }
      },
      decisionForm.status === 'Selected'
        ? 'Candidate Selected (Client)'
        : `Client Decision: ${decisionForm.status}`,
      `${orgClient?.name || user?.clientName} marked ${cand?.fullName || decisionSub.candidateId} as ${decisionForm.status}${decisionForm.status === 'Rejected' && decisionForm.requestMore ? ' and requested more candidates' : ''}.`,
      decisionForm.status === 'Selected'
        ? 'Candidate selected! Proceed to Step 12 to confirm C2H engagement.'
        : decisionForm.status === 'Rejected' && decisionForm.requestMore
          ? 'Feedback logged & TalentBridge notified to send more candidates.'
          : 'Feedback saved.',
      decisionForm.status === 'Selected'
        ? `Candidate selected: ${cand?.fullName || decisionSub.candidateId}`
        : null,
    )

    setDecisionSub(null)
  }

  return (
    <>
      <PageHeader
        title="Steps 10 & 11 — Provide Feedback & Select Candidate?"
        subtitle="Record feedback after reviewing or interviewing candidates. Select (Yes) moves to Confirm Engagement (C2H); Reject (No) notifies TalentBridge for more candidates."
      />

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Requirement</th>
                <th>Submitted</th>
                <th>Current Feedback</th>
                <th>Decision</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {mySubs.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="adm-empty">
                      No submissions awaiting feedback or selection yet.
                    </div>
                  </td>
                </tr>
              ) : (
                mySubs.map((sub) => {
                  const cand = data.candidates.find((c) => c.id === sub.candidateId)
                  const req = data.requirements.find((r) => r.id === sub.requirementId)
                  return (
                    <tr key={sub.id}>
                      <td>
                        <div className="adm-cell-primary">{cand?.fullName || sub.candidateId}</div>
                        <div className="adm-cell-sub">{sub.id}</div>
                      </td>
                      <td>{req?.title || sub.requirementId}</td>
                      <td>{formatDate(sub.submittedAt)}</td>
                      <td style={{ maxWidth: 280 }}>
                        <div style={{ fontSize: 12.5 }}>{sub.clientFeedback}</div>
                        {sub.rejectionReason && (
                          <div className="adm-cell-sub" style={{ color: 'var(--error-icon)' }}>
                            Reason: {sub.rejectionReason}
                          </div>
                        )}
                      </td>
                      <td>
                        <Badge tone={statusTone(sub.status)}>{sub.status}</Badge>
                      </td>
                      <td>
                        <div className="adm-actions-row">
                          <button
                            type="button"
                            className="adm-btn adm-btn-success adm-btn-sm"
                            onClick={() => openDecision(sub, 'Selected')}
                          >
                            Yes · Select
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-danger adm-btn-sm"
                            onClick={() => openDecision(sub, 'Rejected')}
                          >
                            No · Request More
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-ghost adm-btn-sm"
                            onClick={() => openDecision(sub, 'Hold')}
                          >
                            Feedback / Hold
                          </button>
                          {sub.status === 'Selected' && (
                            <button
                              type="button"
                              className="adm-btn-link"
                              onClick={() => onNavigate('engagements')}
                            >
                              Step 12 →
                            </button>
                          )}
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

      {decisionSub && (
        <Modal
          title={`Feedback & Selection (${decisionSub.id})`}
          onClose={() => setDecisionSub(null)}
          footer={
            <>
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setDecisionSub(null)}
              >
                Cancel
              </button>
              <button type="submit" form="org-decision-form" className="adm-btn org-btn-primary">
                Save Decision
              </button>
            </>
          }
        >
          <form
            id="org-decision-form"
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={handleDecisionSave}
          >
            <div className="adm-form-field">
              <label className="adm-form-label">Select Candidate? (Step 11)</label>
              <select
                className="adm-select"
                value={decisionForm.status}
                onChange={(e) => setDecisionForm({ ...decisionForm, status: e.target.value })}
              >
                <option value="Selected">Yes — Select Candidate (Move to C2H Confirmation)</option>
                <option value="Hold">Hold — Need Further Review</option>
                <option value="Rejected">No — Reject Candidate</option>
              </select>
            </div>

            <div className="adm-form-field">
              <label className="adm-form-label">Feedback Notes (Step 10) *</label>
              <textarea
                className="adm-textarea"
                required
                placeholder="Share interview strengths, areas of concern, or hiring rationale..."
                value={decisionForm.clientFeedback}
                onChange={(e) =>
                  setDecisionForm({ ...decisionForm, clientFeedback: e.target.value })
                }
              />
            </div>

            {decisionForm.status === 'Selected' && (
              <div className="adm-form-field">
                <label className="adm-form-label">Proposed Start Date</label>
                <input
                  type="date"
                  className="adm-input"
                  value={decisionForm.startDate}
                  onChange={(e) =>
                    setDecisionForm({ ...decisionForm, startDate: e.target.value })
                  }
                />
              </div>
            )}

            {decisionForm.status === 'Rejected' && (
              <>
                <div className="adm-form-field">
                  <label className="adm-form-label">Rejection Reason *</label>
                  <input
                    className="adm-input"
                    required
                    placeholder="e.g., Rate above budget / missing domain experience"
                    value={decisionForm.rejectionReason}
                    onChange={(e) =>
                      setDecisionForm({ ...decisionForm, rejectionReason: e.target.value })
                    }
                  />
                </div>
                <label className="adm-switch">
                  <input
                    type="checkbox"
                    checked={decisionForm.requestMore}
                    onChange={(e) =>
                      setDecisionForm({ ...decisionForm, requestMore: e.target.checked })
                    }
                  />
                  <span>Automatically ask TalentBridge to send more candidates</span>
                </label>
              </>
            )}
          </form>
        </Modal>
      )}
    </>
  )
}
