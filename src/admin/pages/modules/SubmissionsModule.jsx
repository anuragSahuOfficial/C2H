import { useState } from 'react'
import { Badge, Modal, PageHeader, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { useAdminAuth } from '../../context/AuthContext'
import { formatDate, formatINR, generateId } from '../../utils/formatters'

export function SubmissionsModule() {
  const { data, updateCollection, mutateData, notify } = useAdminData()
  const { user } = useAdminAuth()
  const [submitOpen, setSubmitOpen] = useState(false)
  const [summarySub, setSummarySub] = useState(null)
  const [feedbackSub, setFeedbackSub] = useState(null)
  const [feedbackForm, setFeedbackForm] = useState({
    status: 'Interview Requested',
    clientFeedback: '',
    rejectionReason: '',
  })

  const [form, setForm] = useState({
    candidateId: data.candidates[0]?.id || '',
    requirementId: data.requirements[0]?.id || '',
    allowDuplicate: false,
    duplicateReason: '',
  })
  const [submitError, setSubmitError] = useState('')

  const handleSubmitCandidate = (e) => {
    e.preventDefault()
    setSubmitError('')

    const candidate = data.candidates.find((c) => c.id === form.candidateId)
    const requirement = data.requirements.find((r) => r.id === form.requirementId)
    if (!candidate || !requirement) return

    // Approval check
    if (data.settings.requireScreeningApproval) {
      const approvedScr = data.screenings.find(
        (s) => s.candidateId === candidate.id && s.approvedForSubmission,
      )
      if (!approvedScr) {
        setSubmitError(
          'This candidate requires approved technical screening before submission. Approve them in Technical Screening or use Recruiter Override in Candidate Matching.',
        )
        return
      }
    }

    // Duplicate check
    const existing = data.submissions.find(
      (s) => s.candidateId === candidate.id && s.requirementId === requirement.id,
    )
    if (existing && !form.allowDuplicate) {
      setSubmitError(
        `Duplicate blocked: ${candidate.fullName} was already submitted to ${requirement.id} on ${formatDate(existing.submittedAt)}. Check "Explicitly permit duplicate" to proceed.`,
      )
      return
    }

    const created = {
      id: generateId('SUB'),
      candidateId: candidate.id,
      requirementId: requirement.id,
      clientId: requirement.clientId,
      submittedAt: new Date().toISOString().split('T')[0],
      submittedBy: user?.name || 'Admin',
      status: 'Submitted',
      clientFeedback: 'Awaiting client review.',
      rejectionReason: '',
      overrideJustification: form.allowDuplicate ? form.duplicateReason : '',
      allowDuplicate: form.allowDuplicate,
      resumeAttached: candidate.resumeFileName,
    }

    updateCollection(
      'submissions',
      (list) => [created, ...list],
      'Candidate Submitted',
      `Submitted ${candidate.fullName} to ${requirement.id}${form.allowDuplicate ? ' (duplicate permitted)' : ''}.`,
      'Candidate profile submitted to client.',
      'New client submission',
    )
    setSubmitOpen(false)
    setForm({ ...form, allowDuplicate: false, duplicateReason: '' })
  }

  const openFeedback = (sub) => {
    setFeedbackSub(sub)
    setFeedbackForm({
      status: sub.status,
      clientFeedback: sub.clientFeedback || '',
      rejectionReason: sub.rejectionReason || '',
    })
  }

  const saveFeedback = (e) => {
    e.preventDefault()
    if (!feedbackSub) return

    mutateData(
      (prev) => {
        const nextSubs = prev.submissions.map((s) =>
          s.id === feedbackSub.id
            ? {
                ...s,
                status: feedbackForm.status,
                clientFeedback: feedbackForm.clientFeedback,
                rejectionReason: feedbackForm.status === 'Rejected' ? feedbackForm.rejectionReason : '',
              }
            : s,
        )
        const nextCandidates =
          feedbackForm.status === 'Selected'
            ? prev.candidates.map((c) =>
                c.id === feedbackSub.candidateId ? { ...c, status: 'Selected' } : c,
              )
            : prev.candidates
        return { ...prev, submissions: nextSubs, candidates: nextCandidates }
      },
      'Submission Updated',
      `Updated submission ${feedbackSub.id} status to ${feedbackForm.status}.`,
      'Client feedback saved.',
    )
    setFeedbackSub(null)
  }

  const buildSummaryText = (sub) => {
    const cand = data.candidates.find((c) => c.id === sub.candidateId)
    const req = data.requirements.find((r) => r.id === sub.requirementId)
    const client = data.clients.find((c) => c.id === sub.clientId)
    const scr = data.screenings.find((s) => s.candidateId === sub.candidateId && s.status === 'Completed')
    return [
      `CANDIDATE SUBMISSION SUMMARY — ${sub.id}`,
      `==========================================`,
      `Client: ${client?.name || sub.clientId}`,
      `Requirement: ${req?.title || sub.requirementId} (${req?.id || ''})`,
      `Candidate: ${cand?.fullName || sub.candidateId}`,
      `Current Role: ${cand?.currentRole || '—'}`,
      `Experience: ${cand?.experienceYears || 0} years`,
      `Location: ${cand?.location || '—'}`,
      `Availability / Notice: ${cand?.noticePeriodDays === 0 ? 'Immediate' : `${cand?.noticePeriodDays} days`}`,
      `Expected Comp: ${cand?.expectedMonthlyRate ? `${formatINR(cand.expectedMonthlyRate)}/mo` : '—'}`,
      `Key Skills: ${(cand?.skills || []).join(', ')}`,
      scr
        ? `Internal Screening: ${scr.decision} (Tech ${scr.technicalScore}/100 · Comm ${scr.communicationScore}/100)\nStrengths: ${scr.strengths}`
        : `Internal Screening: Pending`,
      `Authorised Resume: ${sub.resumeAttached} (Consent verified: ${cand?.consent?.clientSharing ? 'Yes' : 'Pending'})`,
      `Submitted By: ${sub.submittedBy} on ${formatDate(sub.submittedAt)}`,
      sub.overrideJustification ? `Override Note: ${sub.overrideJustification}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  }

  return (
    <>
      <PageHeader
        title="Candidate Submission Management"
        subtitle="Submit approved candidates, prevent duplicate submissions, generate professional summaries, and track client feedback."
        actions={
          <button
            type="button"
            className="adm-btn adm-btn-primary"
            onClick={() => {
              setSubmitError('')
              setSubmitOpen(true)
            }}
          >
            + Submit Candidate
          </button>
        }
      />

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Submission / Candidate</th>
                <th>Client & Requirement</th>
                <th>Submitted</th>
                <th>Resume Attached</th>
                <th>Client Feedback / Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.submissions.map((sub) => {
                const cand = data.candidates.find((c) => c.id === sub.candidateId)
                const req = data.requirements.find((r) => r.id === sub.requirementId)
                const client = data.clients.find((c) => c.id === sub.clientId)
                return (
                  <tr key={sub.id}>
                    <td>
                      <div className="adm-cell-primary">{cand?.fullName || sub.candidateId}</div>
                      <div className="adm-cell-sub">
                        {sub.id}
                        {sub.allowDuplicate && ' · Duplicate Permitted'}
                        {sub.overrideJustification && ' · Override'}
                      </div>
                    </td>
                    <td>
                      <div>{client?.name || sub.clientId}</div>
                      <div className="adm-cell-sub">{req?.title || sub.requirementId}</div>
                    </td>
                    <td>
                      <div>{formatDate(sub.submittedAt)}</div>
                      <div className="adm-cell-sub">by {sub.submittedBy}</div>
                    </td>
                    <td>
                      <Badge tone="info">{sub.resumeAttached}</Badge>
                    </td>
                    <td style={{ maxWidth: 260 }}>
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
                          className="adm-btn adm-btn-secondary adm-btn-sm"
                          onClick={() => setSummarySub(sub)}
                        >
                          Summary
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-ghost adm-btn-sm"
                          onClick={() => openFeedback(sub)}
                        >
                          Update Feedback
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {submitOpen && (
        <Modal
          title="Submit Approved Candidate to Client"
          onClose={() => setSubmitOpen(false)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setSubmitOpen(false)}>Cancel</button>
              <button type="submit" form="sub-form" className="adm-btn adm-btn-primary">Submit Profile</button>
            </>
          }
        >
          <form id="sub-form" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={handleSubmitCandidate}>
            <div className="adm-form-field">
              <label className="adm-form-label">Candidate</label>
              <select className="adm-select" value={form.candidateId} onChange={(e) => setForm({ ...form, candidateId: e.target.value })}>
                {data.candidates.map((c) => {
                  const approved = data.screenings.some((s) => s.candidateId === c.id && s.approvedForSubmission)
                  return (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.id}) — {approved ? 'Screening Approved' : 'Needs Approval'}
                    </option>
                  )
                })}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Requirement</label>
              <select className="adm-select" value={form.requirementId} onChange={(e) => setForm({ ...form, requirementId: e.target.value })}>
                {data.requirements.map((r) => (
                  <option key={r.id} value={r.id}>{r.id} — {r.title}</option>
                ))}
              </select>
            </div>
            <label className="adm-switch">
              <input
                type="checkbox"
                checked={form.allowDuplicate}
                onChange={(e) => setForm({ ...form, allowDuplicate: e.target.checked })}
              />
              <span>Explicitly permit duplicate submission if already sent</span>
            </label>
            {form.allowDuplicate && (
              <div className="adm-form-field">
                <label className="adm-form-label">Duplicate permission reason</label>
                <input
                  className="adm-input"
                  value={form.duplicateReason}
                  onChange={(e) => setForm({ ...form, duplicateReason: e.target.value })}
                  placeholder="e.g., Client asked for updated resume re-submission"
                />
              </div>
            )}
            {submitError && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 9,
                  background: 'var(--error-bg)',
                  color: 'var(--error-text)',
                  border: '1px solid var(--error-border)',
                  fontSize: 12.5,
                }}
              >
                {submitError}
              </div>
            )}
          </form>
        </Modal>
      )}

      {summarySub && (
        <Modal
          title="Professional Candidate Submission Summary"
          onClose={() => setSummarySub(null)}
          footer={
            <>
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(buildSummaryText(summarySub))
                  notify('Submission summary copied to clipboard.')
                }}
              >
                Copy Summary
              </button>
              <button type="button" className="adm-btn adm-btn-primary" onClick={() => setSummarySub(null)}>Done</button>
            </>
          }
        >
          <pre className="adm-summary-pre">{buildSummaryText(summarySub)}</pre>
        </Modal>
      )}

      {feedbackSub && (
        <Modal
          title={`Update Client Feedback (${feedbackSub.id})`}
          onClose={() => setFeedbackSub(null)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setFeedbackSub(null)}>Cancel</button>
              <button type="submit" form="fb-form" className="adm-btn adm-btn-primary">Save Feedback</button>
            </>
          }
        >
          <form id="fb-form" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={saveFeedback}>
            <div className="adm-form-field">
              <label className="adm-form-label">Submission Status</label>
              <select className="adm-select" value={feedbackForm.status} onChange={(e) => setFeedbackForm({ ...feedbackForm, status: e.target.value })}>
                <option value="Submitted">Submitted</option>
                <option value="Interview Requested">Interview Requested</option>
                <option value="Selected">Selected</option>
                <option value="Hold">Hold</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Client Feedback</label>
              <textarea
                className="adm-textarea"
                value={feedbackForm.clientFeedback}
                onChange={(e) => setFeedbackForm({ ...feedbackForm, clientFeedback: e.target.value })}
              />
            </div>
            {feedbackForm.status === 'Rejected' && (
              <div className="adm-form-field">
                <label className="adm-form-label">Client Rejection Reason</label>
                <input
                  className="adm-input"
                  required
                  placeholder="e.g., Rate above budget / insufficient domain experience"
                  value={feedbackForm.rejectionReason}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, rejectionReason: e.target.value })}
                />
              </div>
            )}
          </form>
        </Modal>
      )}
    </>
  )
}
