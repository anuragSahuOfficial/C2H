import { useState } from 'react'
import { Badge, Modal, PageHeader } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { useAdminAuth } from '../../context/AuthContext'
import { formatINR, generateId } from '../../utils/formatters'
import { evaluateCandidateMatch } from '../../utils/matchingEngine'

export function MatchingModule({ initialReqId }) {
  const { data, mutateData, logAction, notify } = useAdminData()
  const { user } = useAdminAuth()
  const [reqId, setReqId] = useState(initialReqId || data.requirements[0]?.id || '')
  const [applyMandatoryFilter, setApplyMandatoryFilter] = useState(false)
  const [overrideTarget, setOverrideTarget] = useState(null)
  const [overrideReason, setOverrideReason] = useState('')

  const requirement = data.requirements.find((r) => r.id === reqId) || data.requirements[0]

  const evaluated = data.candidates
    .map((candidate) => ({
      candidate,
      match: evaluateCandidateMatch(candidate, requirement),
    }))
    .filter(({ match }) => (!applyMandatoryFilter ? true : match?.mandatoryEligible))
    .sort((a, b) => (b.match?.totalScore || 0) - (a.match?.totalScore || 0))

  const handleOverrideSubmit = (e) => {
    e.preventDefault()
    if (!overrideTarget || !overrideReason.trim()) return

    const { candidate, match } = overrideTarget
    const clientId = requirement.clientId
    mutateData(
      (prev) => ({
        ...prev,
        submissions: [
          {
            id: generateId('SUB'),
            candidateId: candidate.id,
            requirementId: requirement.id,
            clientId,
            submittedAt: new Date().toISOString().split('T')[0],
            submittedBy: user?.name || 'Admin',
            status: 'Submitted',
            clientFeedback: 'Submitted with recruiter override justification.',
            rejectionReason: '',
            overrideJustification: overrideReason.trim(),
            allowDuplicate: false,
            resumeAttached: candidate.resumeFileName,
          },
          ...prev.submissions,
        ],
      }),
      'Match Override Submission',
      `Override-submitted ${candidate.fullName} (Score ${match.totalScore}%) to ${requirement.id}. Reason: ${overrideReason.trim()}`,
      `Override logged & submitted ${candidate.fullName}.`,
    )
    setOverrideTarget(null)
    setOverrideReason('')
  }

  const handleShortlist = (candidate, match) => {
    logAction(
      'Candidate Shortlisted',
      `Shortlisted ${candidate.fullName} for ${requirement.id} (Match: ${match.totalScore}%).`,
    )
    notify(`${candidate.fullName} shortlisted for ${requirement.title}.`)
  }

  return (
    <>
      <PageHeader
        title="Candidate Matching Engine"
        subtitle="Explainable skill, experience, and availability match scores. Candidates are never auto-rejected solely by score."
      />

      <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="adm-toolbar" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label className="adm-form-label" htmlFor="match-req-select">
              Requirement:
            </label>
            <select
              id="match-req-select"
              className="adm-select"
              style={{ minWidth: 320 }}
              value={reqId}
              onChange={(e) => setReqId(e.target.value)}
            >
              {data.requirements.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} — {r.title} ({r.workMode}, {r.experienceMin}–{r.experienceMax}y)
                </option>
              ))}
            </select>
          </div>

          <label className="adm-switch">
            <input
              type="checkbox"
              checked={applyMandatoryFilter}
              onChange={(e) => setApplyMandatoryFilter(e.target.checked)}
            />
            <span>Apply mandatory eligibility filter</span>
          </label>
        </div>

        {requirement && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12.5, color: 'var(--text-secondary)' }}>
            <span><strong>Mandatory:</strong> {requirement.mandatorySkills.join(', ')}</span>
            <span>·</span>
            <span><strong>Preferred:</strong> {requirement.preferredSkills.join(', ') || 'None'}</span>
            <span>·</span>
            <span><strong>Max Comp:</strong> {formatINR(requirement.compMax)}/mo</span>
            <span>·</span>
            <span><strong>Mode:</strong> {requirement.workMode} ({requirement.location})</span>
          </div>
        )}
      </div>

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Match Score</th>
                <th>Matching Skills</th>
                <th>Missing Skills</th>
                <th>Eligibility & Availability</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {evaluated.map(({ candidate, match }) => (
                <tr key={candidate.id}>
                  <td>
                    <div className="adm-cell-primary">{candidate.fullName}</div>
                    <div className="adm-cell-sub">
                      {candidate.experienceYears}y exp · {candidate.location} · {formatINR(candidate.expectedMonthlyRate)}/mo
                    </div>
                  </td>
                  <td style={{ minWidth: 160 }}>
                    <div className="adm-bar-row">
                      <div className="adm-bar-head">
                        <strong>{match.totalScore}%</strong>
                        <span className="adm-cell-sub">
                          S:{match.skillScore}% E:{match.experienceScore}%
                        </span>
                      </div>
                      <div className="adm-bar-track">
                        <div
                          className={`adm-bar-fill ${
                            match.totalScore >= 80
                              ? 'success'
                              : match.totalScore >= 55
                                ? 'warning'
                                : 'danger'
                          }`}
                          style={{ width: `${match.totalScore}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="adm-chip-row">
                      {match.matchingSkills.length === 0 ? (
                        <span className="adm-cell-sub">None</span>
                      ) : (
                        match.matchingSkills.map((s) => (
                          <Badge key={s} tone="success">{s}</Badge>
                        ))
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="adm-chip-row">
                      {match.missingSkills.length === 0 ? (
                        <Badge tone="success">No gaps</Badge>
                      ) : (
                        match.missingSkills.map((s) => (
                          <Badge key={s} tone="warning">{s}</Badge>
                        ))
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <Badge tone={match.mandatoryEligible ? 'success' : 'warning'}>
                        {match.mandatoryEligible ? 'Eligible' : 'Review Needed'}
                      </Badge>
                      <div className="adm-cell-sub">
                        {match.availabilityLabel} · Exp: {match.experienceFit}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="adm-actions-row">
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary adm-btn-sm"
                        onClick={() => handleShortlist(candidate, match)}
                      >
                        Shortlist
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-primary adm-btn-sm"
                        onClick={() => {
                          setOverrideTarget({ candidate, match })
                          setOverrideReason('')
                        }}
                      >
                        Override & Submit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {evaluated.length === 0 && (
                <tr>
                  <td colSpan="6" className="adm-empty">
                    No candidates pass the strict mandatory filter. Turn off the filter to review near-matches and apply recruiter overrides.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {overrideTarget && (
        <Modal
          title={`Recruiter Override — ${overrideTarget.candidate.fullName}`}
          onClose={() => setOverrideTarget(null)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setOverrideTarget(null)}>Cancel</button>
              <button type="submit" form="override-form" className="adm-btn adm-btn-primary">Log Override & Submit</button>
            </>
          }
        >
          <p className="adm-card-sub">
            Match score is <strong>{overrideTarget.match.totalScore}%</strong>. Missing skills:{' '}
            {overrideTarget.match.missingSkills.join(', ') || 'None'}. Explain why this candidate should still be submitted.
          </p>
          <form id="override-form" onSubmit={handleOverrideSubmit}>
            <div className="adm-form-field">
              <label className="adm-form-label">Justification (required, saved to audit log) *</label>
              <textarea
                className="adm-textarea"
                required
                placeholder="e.g., Strong comparable framework experience and immediate availability requested by hiring manager."
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
              />
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
