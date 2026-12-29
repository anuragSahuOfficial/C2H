import { useState } from 'react'
import { Badge, Modal, PageHeader, Tabs, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { useAdminAuth } from '../../context/AuthContext'
import { formatDateTime, generateId } from '../../utils/formatters'

export function ScreeningModule() {
  const { data, mutateData, updateCollection } = useAdminData()
  const { user } = useAdminAuth()
  const [tab, setTab] = useState('queue')
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [evalModal, setEvalModal] = useState(null)
  const [newQuestion, setNewQuestion] = useState('')
  const [activeTemplateId, setActiveTemplateId] = useState(data.evaluationTemplates[0]?.id || '')

  const [scheduleForm, setScheduleForm] = useState(() => ({
    candidateId: data.candidates[0]?.id || '',
    requirementId: data.requirements[0]?.id || '',
    screenerName: 'Siddharth Rao',
    templateId: data.evaluationTemplates[0]?.id || '',
    scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
  }))

  const [evalForm, setEvalForm] = useState({
    technicalScore: 75,
    communicationScore: 80,
    strengths: '',
    weaknesses: '',
    feedback: '',
    recommendedCategories: '',
    decision: 'Recommended',
  })

  const handleSchedule = (e) => {
    e.preventDefault()
    const created = {
      id: generateId('SCR'),
      candidateId: scheduleForm.candidateId,
      requirementId: scheduleForm.requirementId,
      screenerName: scheduleForm.screenerName,
      templateId: scheduleForm.templateId,
      scheduledAt: new Date(scheduleForm.scheduledAt).toISOString(),
      status: 'Scheduled',
      technicalScore: 0,
      communicationScore: 0,
      strengths: '',
      weaknesses: '',
      feedback: '',
      recommendedCategories: [],
      decision: 'Pending',
      approvedForSubmission: false,
      approvedBy: null,
      approvedAt: null,
    }

    const cand = data.candidates.find((c) => c.id === created.candidateId)
    mutateData(
      (prev) => ({
        ...prev,
        screenings: [created, ...prev.screenings],
        interviews: [
          {
            id: generateId('INT'),
            type: 'Internal Technical',
            candidateId: created.candidateId,
            requirementId: created.requirementId,
            interviewer: created.screenerName,
            scheduledAt: created.scheduledAt,
            mode: 'Video (Google Meet)',
            status: 'Scheduled',
            feedback: '',
            cancelReason: '',
          },
          ...prev.interviews,
        ],
      }),
      'Screening Scheduled',
      `Scheduled technical screening for ${cand?.fullName || created.candidateId} with ${created.screenerName}.`,
      'Screening interview scheduled.',
      'Technical screening scheduled',
    )
    setScheduleOpen(false)
  }

  const openEvaluation = (screening) => {
    setEvalModal(screening)
    setEvalForm({
      technicalScore: screening.technicalScore || 75,
      communicationScore: screening.communicationScore || 78,
      strengths: screening.strengths || '',
      weaknesses: screening.weaknesses || '',
      feedback: screening.feedback || '',
      recommendedCategories: (screening.recommendedCategories || []).join(', '),
      decision: screening.decision === 'Pending' ? 'Recommended' : screening.decision,
    })
  }

  const submitEvaluation = (e) => {
    e.preventDefault()
    if (!evalModal) return
    const cand = data.candidates.find((c) => c.id === evalModal.candidateId)
    const cats = evalForm.recommendedCategories.split(',').map((s) => s.trim()).filter(Boolean)

    mutateData(
      (prev) => ({
        ...prev,
        screenings: prev.screenings.map((s) =>
          s.id === evalModal.id
            ? {
                ...s,
                status: 'Completed',
                technicalScore: Number(evalForm.technicalScore),
                communicationScore: Number(evalForm.communicationScore),
                strengths: evalForm.strengths,
                weaknesses: evalForm.weaknesses,
                feedback: evalForm.feedback,
                recommendedCategories: cats,
                decision: evalForm.decision,
              }
            : s,
        ),
        candidates: prev.candidates.map((c) =>
          c.id === evalModal.candidateId
            ? {
                ...c,
                status:
                  evalForm.decision === 'Recommended'
                    ? 'Recommended'
                    : evalForm.decision === 'Hold'
                      ? 'Hold'
                      : 'Not Suitable',
              }
            : c,
        ),
      }),
      'Screening Completed',
      `Recorded ${evalForm.decision} (${evalForm.technicalScore}/100) for ${cand?.fullName || evalModal.candidateId}.`,
      'Evaluation saved.',
    )
    setEvalModal(null)
  }

  const approveForSubmission = (screening) => {
    const cand = data.candidates.find((c) => c.id === screening.candidateId)
    updateCollection(
      'screenings',
      (list) =>
        list.map((s) =>
          s.id === screening.id
            ? {
                ...s,
                approvedForSubmission: true,
                approvedBy: user?.name || 'Admin',
                approvedAt: new Date().toISOString(),
              }
            : s,
        ),
      'Screening Approved',
      `Approved ${cand?.fullName || screening.candidateId} (${screening.id}) for client submission.`,
      'Approved for client submission.',
    )
  }

  const addQuestionToTemplate = (e) => {
    e.preventDefault()
    if (!newQuestion.trim() || !activeTemplateId) return
    updateCollection(
      'evaluationTemplates',
      (list) =>
        list.map((tpl) =>
          tpl.id === activeTemplateId
            ? { ...tpl, questions: [...tpl.questions, newQuestion.trim()] }
            : tpl,
        ),
      'Question Added',
      `Added interview question to template ${activeTemplateId}.`,
      'Interview question added.',
    )
    setNewQuestion('')
  }

  const activeTemplate = data.evaluationTemplates.find((t) => t.id === activeTemplateId)

  return (
    <>
      <PageHeader
        title="Technical Screening Module"
        subtitle="Schedule screenings, manage evaluation templates & questions, score candidates, and enforce submission approval."
        actions={
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => setScheduleOpen(true)}>
            + Schedule Screening
          </button>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'queue', label: `Screening Evaluations (${data.screenings.length})` },
          { id: 'templates', label: `Evaluation Templates & Questions (${data.evaluationTemplates.length})` },
        ]}
      />

      {tab === 'queue' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Candidate / Role</th>
                  <th>Screener & Schedule</th>
                  <th>Scores (Tech / Comm)</th>
                  <th>Decision</th>
                  <th>Client Approval</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.screenings.map((scr) => {
                  const cand = data.candidates.find((c) => c.id === scr.candidateId)
                  const req = data.requirements.find((r) => r.id === scr.requirementId)
                  return (
                    <tr key={scr.id}>
                      <td>
                        <div className="adm-cell-primary">{cand?.fullName || scr.candidateId}</div>
                        <div className="adm-cell-sub">{scr.id} · {req?.title || scr.requirementId}</div>
                      </td>
                      <td>
                        <div>{scr.screenerName}</div>
                        <div className="adm-cell-sub">{formatDateTime(scr.scheduledAt)}</div>
                      </td>
                      <td>
                        {scr.status === 'Completed' ? (
                          <div>
                            <strong>{scr.technicalScore}</strong> / 100 · Comm: <strong>{scr.communicationScore}</strong>
                          </div>
                        ) : (
                          <span className="adm-cell-sub">Pending evaluation</span>
                        )}
                      </td>
                      <td>
                        <Badge tone={statusTone(scr.decision)}>{scr.decision}</Badge>
                      </td>
                      <td>
                        {scr.approvedForSubmission ? (
                          <div>
                            <Badge tone="success">Approved</Badge>
                            <div className="adm-cell-sub">by {scr.approvedBy}</div>
                          </div>
                        ) : (
                          <Badge tone="warning">Approval Required</Badge>
                        )}
                      </td>
                      <td>
                        <div className="adm-actions-row">
                          <button
                            type="button"
                            className="adm-btn adm-btn-secondary adm-btn-sm"
                            onClick={() => openEvaluation(scr)}
                          >
                            {scr.status === 'Completed' ? 'Edit Score' : 'Evaluate'}
                          </button>
                          {scr.status === 'Completed' &&
                            scr.decision === 'Recommended' &&
                            !scr.approvedForSubmission && (
                              <button
                                type="button"
                                className="adm-btn adm-btn-success adm-btn-sm"
                                onClick={() => approveForSubmission(scr)}
                              >
                                Approve
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'templates' && (
        <div className="adm-grid-2">
          <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="adm-card-title">Templates</h2>
            {data.evaluationTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className={`adm-btn ${activeTemplateId === tpl.id ? 'adm-btn-primary' : 'adm-btn-secondary'}`}
                style={{ justifyContent: 'space-between' }}
                onClick={() => setActiveTemplateId(tpl.id)}
              >
                <span>{tpl.name}</span>
                <span>{tpl.questions.length} Q</span>
              </button>
            ))}
          </div>

          <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {activeTemplate ? (
              <>
                <div>
                  <h2 className="adm-card-title">{activeTemplate.name}</h2>
                  <p className="adm-card-sub">Category: {activeTemplate.category}</p>
                </div>
                <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
                  {activeTemplate.questions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ol>
                <form onSubmit={addQuestionToTemplate} style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <input
                    className="adm-input"
                    placeholder="Add a new interview question..."
                    value={newQuestion}
                    onChange={(e) => setNewQuestion(e.target.value)}
                  />
                  <button type="submit" className="adm-btn adm-btn-primary">Add</button>
                </form>
              </>
            ) : (
              <div className="adm-empty">Select a template to manage questions.</div>
            )}
          </div>
        </div>
      )}

      {scheduleOpen && (
        <Modal
          title="Schedule Technical Screening"
          onClose={() => setScheduleOpen(false)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setScheduleOpen(false)}>Cancel</button>
              <button type="submit" form="schedule-scr-form" className="adm-btn adm-btn-primary">Schedule</button>
            </>
          }
        >
          <form id="schedule-scr-form" className="adm-form-grid" onSubmit={handleSchedule}>
            <div className="adm-form-field">
              <label className="adm-form-label">Candidate</label>
              <select className="adm-select" value={scheduleForm.candidateId} onChange={(e) => setScheduleForm({ ...scheduleForm, candidateId: e.target.value })}>
                {data.candidates.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.id})</option>)}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Requirement</label>
              <select className="adm-select" value={scheduleForm.requirementId} onChange={(e) => setScheduleForm({ ...scheduleForm, requirementId: e.target.value })}>
                {data.requirements.map((r) => <option key={r.id} value={r.id}>{r.title} ({r.id})</option>)}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Technical Screener</label>
              <select className="adm-select" value={scheduleForm.screenerName} onChange={(e) => setScheduleForm({ ...scheduleForm, screenerName: e.target.value })}>
                {data.users.map((u) => <option key={u.id} value={u.name}>{u.name} ({u.role})</option>)}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Evaluation Template</label>
              <select className="adm-select" value={scheduleForm.templateId} onChange={(e) => setScheduleForm({ ...scheduleForm, templateId: e.target.value })}>
                {data.evaluationTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Date & Time</label>
              <input
                type="datetime-local"
                className="adm-input"
                required
                value={scheduleForm.scheduledAt}
                onChange={(e) => setScheduleForm({ ...scheduleForm, scheduledAt: e.target.value })}
              />
            </div>
          </form>
        </Modal>
      )}

      {evalModal && (
        <Modal
          wide
          title={`Record Screening Evaluation (${evalModal.id})`}
          onClose={() => setEvalModal(null)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setEvalModal(null)}>Cancel</button>
              <button type="submit" form="eval-form" className="adm-btn adm-btn-primary">Save Evaluation</button>
            </>
          }
        >
          <form id="eval-form" className="adm-form-grid" onSubmit={submitEvaluation}>
            <div className="adm-form-field">
              <label className="adm-form-label">Technical Score: {evalForm.technicalScore}/100</label>
              <input
                type="range"
                min="0"
                max="100"
                value={evalForm.technicalScore}
                onChange={(e) => setEvalForm({ ...evalForm, technicalScore: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Communication Score: {evalForm.communicationScore}/100</label>
              <input
                type="range"
                min="0"
                max="100"
                value={evalForm.communicationScore}
                onChange={(e) => setEvalForm({ ...evalForm, communicationScore: e.target.value })}
              />
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Strengths</label>
              <textarea className="adm-textarea" value={evalForm.strengths} onChange={(e) => setEvalForm({ ...evalForm, strengths: e.target.value })} />
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Weaknesses / Gaps</label>
              <textarea className="adm-textarea" value={evalForm.weaknesses} onChange={(e) => setEvalForm({ ...evalForm, weaknesses: e.target.value })} />
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Interviewer Feedback</label>
              <textarea className="adm-textarea" required value={evalForm.feedback} onChange={(e) => setEvalForm({ ...evalForm, feedback: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Recommended Job Categories</label>
              <input
                className="adm-input"
                placeholder="Frontend Development, UI Architecture"
                value={evalForm.recommendedCategories}
                onChange={(e) => setEvalForm({ ...evalForm, recommendedCategories: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Decision</label>
              <select className="adm-select" value={evalForm.decision} onChange={(e) => setEvalForm({ ...evalForm, decision: e.target.value })}>
                <option value="Recommended">Recommended</option>
                <option value="Hold">Hold</option>
                <option value="Not Suitable">Not Suitable</option>
              </select>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
