import { useState } from 'react'
import { Badge, Modal, PageHeader, Tabs, statusTone } from '../../../admin/components/AdminUI'
import { useAdminData } from '../../../admin/context/AdminDataContext'
import { formatDateTime, generateId, getMonthDays } from '../../../admin/utils/formatters'
import { useOrgAuth } from '../../context/OrgAuthContext'

export function OrgInterviewsModule({ onNavigate }) {
  const { user } = useOrgAuth()
  const { data, updateCollection, notify } = useAdminData()
  const [view, setView] = useState('list')
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [actionModal, setActionModal] = useState(null) // { interview, mode: 'reschedule'|'cancel'|'feedback' }
  const [modalValue, setModalValue] = useState('')

  const orgClient = data.clients.find((c) => c.id === user?.clientId)
  const canSchedule = orgClient?.portalAccess?.scheduleInterviews !== false

  const myReqs = data.requirements.filter((r) => r.clientId === user?.clientId)
  const myReqIds = new Set(myReqs.map((r) => r.id))
  const mySubs = data.submissions.filter((s) => s.clientId === user?.clientId)
  const submittedCandIds = new Set(mySubs.map((s) => s.candidateId))
  const eligibleCandidates = data.candidates.filter((c) => submittedCandIds.has(c.id))

  const myInterviews = data.interviews.filter(
    (i) => myReqIds.has(i.requirementId) && i.type === 'Client Interview',
  )

  const [form, setForm] = useState(() => ({
    candidateId: eligibleCandidates[0]?.id || '',
    requirementId: myReqs[0]?.id || '',
    interviewer: `${user?.name} (${orgClient?.name || user?.clientName})`,
    scheduledAt: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 16),
    mode: 'Video (Google Meet)',
  }))

  const now = new Date()
  const { firstDay, totalDays } = getMonthDays(now.getFullYear(), now.getMonth())
  const monthLabel = now.toLocaleString('en-IN', { month: 'long', year: 'numeric' })

  const filtered =
    view === 'history'
      ? myInterviews.filter((i) => i.status === 'Completed' || i.status === 'Cancelled')
      : myInterviews

  const openSchedule = () => {
    if (!canSchedule) {
      notify('Interview scheduling is disabled for your organisation by Admin.', 'info')
      return
    }
    setForm({
      candidateId: eligibleCandidates[0]?.id || '',
      requirementId: myReqs[0]?.id || '',
      interviewer: `${user?.name} (${orgClient?.name || user?.clientName})`,
      scheduledAt: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 16),
      mode: 'Video (Google Meet)',
    })
    setScheduleOpen(true)
  }

  const handleSchedule = (e) => {
    e.preventDefault()
    if (!form.candidateId || !form.requirementId) return
    const created = {
      id: generateId('INT'),
      type: 'Client Interview',
      ...form,
      scheduledAt: new Date(form.scheduledAt).toISOString(),
      status: 'Scheduled',
      feedback: '',
      cancelReason: '',
    }
    const cand = data.candidates.find((c) => c.id === created.candidateId)
    updateCollection(
      'interviews',
      (list) => [created, ...list],
      'Client Interview Scheduled',
      `${orgClient?.name || user?.clientName} scheduled client interview for ${cand?.fullName || created.candidateId}.`,
      'Client interview scheduled & TalentBridge notified.',
      `Client interview scheduled: ${cand?.fullName || created.candidateId}`,
    )
    setScheduleOpen(false)
  }

  const handleActionSubmit = (e) => {
    e.preventDefault()
    if (!actionModal) return
    const { interview, mode } = actionModal

    if (mode === 'reschedule') {
      updateCollection(
        'interviews',
        (list) =>
          list.map((i) =>
            i.id === interview.id
              ? { ...i, scheduledAt: new Date(modalValue).toISOString(), status: 'Scheduled' }
              : i,
          ),
        'Client Interview Rescheduled',
        `Rescheduled interview ${interview.id} to ${formatDateTime(modalValue)}.`,
        'Interview rescheduled.',
      )
    } else if (mode === 'cancel') {
      updateCollection(
        'interviews',
        (list) =>
          list.map((i) =>
            i.id === interview.id
              ? { ...i, status: 'Cancelled', cancelReason: modalValue }
              : i,
          ),
        'Client Interview Cancelled',
        `Cancelled interview ${interview.id}. Reason: ${modalValue}`,
        'Interview cancelled.',
      )
    } else if (mode === 'feedback') {
      updateCollection(
        'interviews',
        (list) =>
          list.map((i) =>
            i.id === interview.id
              ? { ...i, status: 'Completed', feedback: modalValue }
              : i,
          ),
        'Client Interview Feedback Logged',
        `Logged client feedback for interview ${interview.id}.`,
        'Feedback saved. Proceed to Select Candidate? (Step 11).',
      )
    }
    setActionModal(null)
    setModalValue('')
  }

  const requestMoreForInterview = (intv) => {
    const req = myReqs.find((r) => r.id === intv.requirementId)
    updateCollection(
      'notifications',
      (list) => [
        {
          id: generateId('NOT'),
          title: `More candidates requested (${req?.id || intv.requirementId})`,
          detail: `${orgClient?.name || user?.clientName} requested more candidates following interview ${intv.id}.`,
          read: false,
          time: 'Just now',
        },
        ...list,
      ],
      'Request More Candidates',
      `${orgClient?.name || user?.clientName} requested additional candidates after ${intv.id}.`,
      'Request sent to TalentBridge.',
    )
  }

  return (
    <>
      <PageHeader
        title="Step 9 — Schedule Client Interview"
        subtitle="Coordinate client interviews with recommended candidates, manage calendar slots, and log feedback for selection."
        actions={
          <button
            type="button"
            className="adm-btn org-btn-primary"
            onClick={openSchedule}
            disabled={!canSchedule || eligibleCandidates.length === 0}
          >
            + Schedule Client Interview
          </button>
        }
      />

      {eligibleCandidates.length === 0 && (
        <div className="org-info-banner">
          <span>
            No candidates have been submitted to your organisation yet. Once TalentBridge submits profiles (Step 7), you can schedule client interviews here.
          </span>
          <button
            type="button"
            className="adm-btn adm-btn-secondary adm-btn-sm"
            onClick={() => onNavigate('candidates')}
          >
            Go to Recommended Candidates
          </button>
        </div>
      )}

      <div className="adm-toolbar" style={{ justifyContent: 'space-between' }}>
        <Tabs
          active={view}
          onChange={setView}
          tabs={[
            { id: 'list', label: 'All Client Interviews' },
            { id: 'calendar', label: `Calendar (${monthLabel})` },
            { id: 'history', label: 'History' },
          ]}
        />
      </div>

      {(view === 'list' || view === 'history') && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Requirement</th>
                  <th>Interviewer & Mode</th>
                  <th>Date & Time</th>
                  <th>Status / Feedback</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="adm-empty">No client interviews scheduled yet.</div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((intv) => {
                    const cand = data.candidates.find((c) => c.id === intv.candidateId)
                    const req = data.requirements.find((r) => r.id === intv.requirementId)
                    return (
                      <tr key={intv.id}>
                        <td>
                          <div className="adm-cell-primary">{cand?.fullName || intv.candidateId}</div>
                          <div className="adm-cell-sub">{intv.id}</div>
                        </td>
                        <td>{req?.title || intv.requirementId}</td>
                        <td>
                          <div>{intv.interviewer}</div>
                          <div className="adm-cell-sub">{intv.mode}</div>
                        </td>
                        <td>{formatDateTime(intv.scheduledAt)}</td>
                        <td style={{ maxWidth: 230 }}>
                          <Badge tone={statusTone(intv.status)}>{intv.status}</Badge>
                          {intv.feedback && <div className="adm-cell-sub">{intv.feedback}</div>}
                          {intv.cancelReason && (
                            <div className="adm-cell-sub" style={{ color: 'var(--error-icon)' }}>
                              Cancel: {intv.cancelReason}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="adm-actions-row">
                            <button
                              type="button"
                              className="adm-btn adm-btn-secondary adm-btn-sm"
                              onClick={() => {
                                setActionModal({ interview: intv, mode: 'feedback' })
                                setModalValue(intv.feedback || '')
                              }}
                            >
                              Log Feedback
                            </button>
                            <button
                              type="button"
                              className="adm-btn adm-btn-ghost adm-btn-sm"
                              onClick={() => requestMoreForInterview(intv)}
                            >
                              Request More
                            </button>
                            {intv.status !== 'Cancelled' && (
                              <>
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-ghost adm-btn-sm"
                                  onClick={() => {
                                    setActionModal({ interview: intv, mode: 'reschedule' })
                                    setModalValue(new Date(intv.scheduledAt).toISOString().slice(0, 16))
                                  }}
                                >
                                  Reschedule
                                </button>
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-danger adm-btn-sm"
                                  onClick={() => {
                                    setActionModal({ interview: intv, mode: 'cancel' })
                                    setModalValue('')
                                  }}
                                >
                                  Cancel
                                </button>
                              </>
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
      )}

      {view === 'calendar' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-calendar-grid">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div className="adm-calendar-head" key={d}>{d}</div>
            ))}
            {Array.from({ length: firstDay }).map((_, idx) => (
              <div className="adm-calendar-cell empty" key={`empty-${idx}`} />
            ))}
            {Array.from({ length: totalDays }).map((_, idx) => {
              const day = idx + 1
              const dayEvents = filtered.filter((intv) => {
                const dt = new Date(intv.scheduledAt)
                return (
                  dt.getFullYear() === now.getFullYear() &&
                  dt.getMonth() === now.getMonth() &&
                  dt.getDate() === day
                )
              })
              return (
                <div className="adm-calendar-cell" key={day}>
                  <span className="adm-calendar-day">{day}</span>
                  {dayEvents.map((ev) => {
                    const cand = data.candidates.find((c) => c.id === ev.candidateId)
                    return (
                      <div
                        key={ev.id}
                        className="adm-calendar-event client"
                        title={`${cand?.fullName || ev.candidateId} (${ev.status})`}
                      >
                        {cand?.fullName?.split(' ')[0] || ev.candidateId} ·{' '}
                        {new Date(ev.scheduledAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {scheduleOpen && (
        <Modal
          title="Schedule Client Interview"
          onClose={() => setScheduleOpen(false)}
          footer={
            <>
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setScheduleOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" form="org-intv-form" className="adm-btn org-btn-primary">
                Schedule Interview
              </button>
            </>
          }
        >
          <form id="org-intv-form" className="adm-form-grid" onSubmit={handleSchedule}>
            <div className="adm-form-field">
              <label className="adm-form-label">Submitted Candidate</label>
              <select
                className="adm-select"
                required
                value={form.candidateId}
                onChange={(e) => setForm({ ...form, candidateId: e.target.value })}
              >
                {eligibleCandidates.map((c) => (
                  <option key={c.id} value={c.id}>{c.fullName}</option>
                ))}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Requirement</label>
              <select
                className="adm-select"
                required
                value={form.requirementId}
                onChange={(e) => setForm({ ...form, requirementId: e.target.value })}
              >
                {myReqs.map((r) => (
                  <option key={r.id} value={r.id}>{r.title}</option>
                ))}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Interviewer</label>
              <input
                className="adm-input"
                required
                value={form.interviewer}
                onChange={(e) => setForm({ ...form, interviewer: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Mode</label>
              <select
                className="adm-select"
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value })}
              >
                <option value="Video (Google Meet)">Video (Google Meet)</option>
                <option value="Video (Zoom)">Video (Zoom)</option>
                <option value="Video (Microsoft Teams)">Video (Microsoft Teams)</option>
                <option value="In-person">In-person</option>
              </select>
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Date & Time</label>
              <input
                type="datetime-local"
                className="adm-input"
                required
                value={form.scheduledAt}
                onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
              />
            </div>
          </form>
        </Modal>
      )}

      {actionModal && (
        <Modal
          title={
            actionModal.mode === 'reschedule'
              ? 'Reschedule Client Interview'
              : actionModal.mode === 'cancel'
                ? 'Cancel Client Interview'
                : 'Log Interview Feedback (Step 10)'
          }
          onClose={() => setActionModal(null)}
          footer={
            <>
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setActionModal(null)}
              >
                Close
              </button>
              <button type="submit" form="org-intv-action" className="adm-btn org-btn-primary">
                Confirm
              </button>
            </>
          }
        >
          <form id="org-intv-action" onSubmit={handleActionSubmit}>
            {actionModal.mode === 'reschedule' ? (
              <div className="adm-form-field">
                <label className="adm-form-label">New Date & Time</label>
                <input
                  type="datetime-local"
                  className="adm-input"
                  required
                  value={modalValue}
                  onChange={(e) => setModalValue(e.target.value)}
                />
              </div>
            ) : (
              <div className="adm-form-field">
                <label className="adm-form-label">
                  {actionModal.mode === 'cancel' ? 'Cancellation Reason *' : 'Feedback Notes *'}
                </label>
                <textarea
                  className="adm-textarea"
                  required
                  value={modalValue}
                  onChange={(e) => setModalValue(e.target.value)}
                />
              </div>
            )}
          </form>
        </Modal>
      )}
    </>
  )
}
