import { useState } from 'react'
import { Badge, Modal, PageHeader, Tabs, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { formatDateTime, generateId, getMonthDays } from '../../utils/formatters'

export function InterviewsModule() {
  const { data, updateCollection } = useAdminData()
  const [view, setView] = useState('list')
  const [typeFilter, setTypeFilter] = useState('All')
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [actionModal, setActionModal] = useState(null) // { interview, mode: 'reschedule'|'cancel'|'feedback' }
  const [modalValue, setModalValue] = useState('')

  const [form, setForm] = useState(() => ({
    type: 'Client Interview',
    candidateId: data.candidates[0]?.id || '',
    requirementId: data.requirements[0]?.id || '',
    interviewer: 'Priya Menon (FinEdge)',
    scheduledAt: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 16),
    mode: 'Video (Google Meet)',
  }))

  const now = new Date()
  const { firstDay, totalDays } = getMonthDays(now.getFullYear(), now.getMonth())
  const monthLabel = now.toLocaleString('en-IN', { month: 'long', year: 'numeric' })

  const filtered = data.interviews.filter((i) => {
    const matchType = typeFilter === 'All' || i.type === typeFilter
    if (view === 'history') return matchType && (i.status === 'Completed' || i.status === 'Cancelled')
    return matchType
  })

  const handleSchedule = (e) => {
    e.preventDefault()
    const created = {
      id: generateId('INT'),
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
      'Interview Scheduled',
      `Scheduled ${created.type} for ${cand?.fullName || created.candidateId} with ${created.interviewer}.`,
      'Interview scheduled & notification queued.',
      `Interview scheduled: ${cand?.fullName || created.candidateId}`,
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
        'Interview Rescheduled',
        `Rescheduled interview ${interview.id} to ${formatDateTime(modalValue)}.`,
        'Interview rescheduled.',
        `Interview rescheduled (${interview.id})`,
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
        'Interview Cancelled',
        `Cancelled interview ${interview.id}. Reason: ${modalValue}`,
        'Interview cancelled & logged.',
        `Interview cancelled (${interview.id})`,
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
        'Interview Feedback Logged',
        `Recorded feedback for interview ${interview.id}.`,
        'Feedback saved.',
      )
    }
    setActionModal(null)
    setModalValue('')
  }

  return (
    <>
      <PageHeader
        title="Interview Management"
        subtitle="Manage internal technical & client interviews, calendar view, rescheduling, cancellations, feedback, and history."
        actions={
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => setScheduleOpen(true)}>
            + Schedule Interview
          </button>
        }
      />

      <div className="adm-toolbar" style={{ justifyContent: 'space-between' }}>
        <Tabs
          active={view}
          onChange={setView}
          tabs={[
            { id: 'list', label: 'All Interviews' },
            { id: 'calendar', label: `Calendar (${monthLabel})` },
            { id: 'history', label: 'Interview History' },
          ]}
        />
        <select className="adm-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="All">All Types</option>
          <option value="Internal Technical">Internal Technical</option>
          <option value="Client Interview">Client Interview</option>
        </select>
      </div>

      {(view === 'list' || view === 'history') && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Type / Candidate</th>
                  <th>Requirement</th>
                  <th>Interviewer & Mode</th>
                  <th>Date & Time</th>
                  <th>Status / Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((intv) => {
                  const cand = data.candidates.find((c) => c.id === intv.candidateId)
                  const req = data.requirements.find((r) => r.id === intv.requirementId)
                  return (
                    <tr key={intv.id}>
                      <td>
                        <div className="adm-cell-primary">{cand?.fullName || intv.candidateId}</div>
                        <div className="adm-cell-sub">{intv.id} · {intv.type}</div>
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
                            Feedback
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
                })}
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
                        className={`adm-calendar-event ${ev.type === 'Client Interview' ? 'client' : ''}`}
                        title={`${ev.type} — ${cand?.fullName || ev.candidateId} (${ev.status})`}
                      >
                        {cand?.fullName?.split(' ')[0] || ev.candidateId} ·{' '}
                        {new Date(ev.scheduledAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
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
          title="Schedule Interview"
          onClose={() => setScheduleOpen(false)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setScheduleOpen(false)}>Cancel</button>
              <button type="submit" form="intv-form" className="adm-btn adm-btn-primary">Schedule</button>
            </>
          }
        >
          <form id="intv-form" className="adm-form-grid" onSubmit={handleSchedule}>
            <div className="adm-form-field">
              <label className="adm-form-label">Interview Type</label>
              <select className="adm-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="Internal Technical">Internal Technical</option>
                <option value="Client Interview">Client Interview</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Mode</label>
              <select className="adm-select" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                <option value="Video (Google Meet)">Video (Google Meet)</option>
                <option value="Video (Zoom)">Video (Zoom)</option>
                <option value="Video (Microsoft Teams)">Video (Microsoft Teams)</option>
                <option value="In-person">In-person</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Candidate</label>
              <select className="adm-select" value={form.candidateId} onChange={(e) => setForm({ ...form, candidateId: e.target.value })}>
                {data.candidates.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Requirement</label>
              <select className="adm-select" value={form.requirementId} onChange={(e) => setForm({ ...form, requirementId: e.target.value })}>
                {data.requirements.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Interviewer</label>
              <input className="adm-input" required value={form.interviewer} onChange={(e) => setForm({ ...form, interviewer: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Date & Time</label>
              <input type="datetime-local" className="adm-input" required value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}

      {actionModal && (
        <Modal
          title={
            actionModal.mode === 'reschedule'
              ? 'Reschedule Interview'
              : actionModal.mode === 'cancel'
                ? 'Cancel Interview'
                : 'Record Interview Feedback'
          }
          onClose={() => setActionModal(null)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setActionModal(null)}>Close</button>
              <button type="submit" form="intv-action-form" className="adm-btn adm-btn-primary">Confirm</button>
            </>
          }
        >
          <form id="intv-action-form" onSubmit={handleActionSubmit}>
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
