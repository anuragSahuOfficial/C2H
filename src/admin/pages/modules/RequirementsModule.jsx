import { useState } from 'react'
import { Badge, Modal, PageHeader, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { formatDate, formatINR, generateId } from '../../utils/formatters'

const EMPTY_REQ = {
  clientId: '',
  title: '',
  description: '',
  mandatorySkills: '',
  preferredSkills: '',
  experienceMin: 3,
  experienceMax: 7,
  location: 'Bengaluru',
  workMode: 'Hybrid',
  contractDuration: '6 Months (C2H)',
  compMin: 100000,
  compMax: 160000,
  billingRate: 230000,
  vacancies: 1,
  joiningDate: '',
  availability: 'Immediate to 30 days',
  commercialModel: 'C2H',
  priority: 'High',
  assignedRecruiter: 'Meera Nair',
}

export function RequirementsModule({ onNavigate }) {
  const { data, updateCollection } = useAdminData()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_REQ)

  const recruiters = data.users.map((u) => u.name)

  const filtered = data.requirements.filter((r) => {
    const client = data.clients.find((c) => c.id === r.clientId)
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      (client?.name || '').toLowerCase().includes(q) ||
      r.mandatorySkills.some((s) => s.toLowerCase().includes(q))
    const matchStatus = statusFilter === 'All' || r.status === statusFilter
    const matchPriority = priorityFilter === 'All' || r.priority === priorityFilter
    return matchSearch && matchStatus && matchPriority
  })

  const openAdd = () => {
    setEditingId(null)
    setForm({
      ...EMPTY_REQ,
      clientId: data.clients[0]?.id || '',
      joiningDate: new Date(Date.now() + 20 * 86400000).toISOString().split('T')[0],
    })
    setModalOpen(true)
  }

  const openEdit = (req) => {
    setEditingId(req.id)
    setForm({
      ...req,
      mandatorySkills: req.mandatorySkills.join(', '),
      preferredSkills: req.preferredSkills.join(', '),
    })
    setModalOpen(true)
  }

  const handleSave = (e) => {
    e.preventDefault()
    const payload = {
      clientId: form.clientId,
      title: form.title.trim(),
      description: form.description.trim(),
      mandatorySkills: form.mandatorySkills.split(',').map((s) => s.trim()).filter(Boolean),
      preferredSkills: form.preferredSkills.split(',').map((s) => s.trim()).filter(Boolean),
      experienceMin: Number(form.experienceMin) || 0,
      experienceMax: Number(form.experienceMax) || 0,
      location: form.location.trim(),
      workMode: form.workMode,
      contractDuration: form.contractDuration.trim(),
      compMin: Number(form.compMin) || 0,
      compMax: Number(form.compMax) || 0,
      billingRate: Number(form.billingRate) || 0,
      vacancies: Number(form.vacancies) || 1,
      joiningDate: form.joiningDate,
      availability: form.availability.trim(),
      commercialModel: form.commercialModel,
      priority: form.priority,
      assignedRecruiter: form.assignedRecruiter,
    }

    if (editingId) {
      updateCollection(
        'requirements',
        (list) => list.map((r) => (r.id === editingId ? { ...r, ...payload } : r)),
        'Requirement Updated',
        `Updated requirement ${editingId}: ${payload.title}.`,
        'Requirement updated.',
      )
    } else {
      const created = {
        id: generateId('REQ'),
        ...payload,
        status: 'Active',
        approved: false,
        createdAt: new Date().toISOString().split('T')[0],
      }
      updateCollection(
        'requirements',
        (list) => [created, ...list],
        'Requirement Created',
        `Created requirement ${created.id}: ${created.title}.`,
        'New requirement created (pending approval).',
      )
    }
    setModalOpen(false)
  }

  const setReqStatus = (req, status) => {
    updateCollection(
      'requirements',
      (list) => list.map((r) => (r.id === req.id ? { ...r, status } : r)),
      `Requirement ${status}`,
      `Changed status of ${req.id} (${req.title}) to ${status}.`,
      `Requirement marked ${status}.`,
    )
  }

  const approveReq = (req) => {
    updateCollection(
      'requirements',
      (list) => list.map((r) => (r.id === req.id ? { ...r, approved: true } : r)),
      'Requirement Approved',
      `Approved requirement ${req.id}: ${req.title}.`,
      'Requirement approved for sourcing.',
    )
  }

  return (
    <>
      <PageHeader
        title="Requirement Management"
        subtitle="Create, approve, assign recruiters, set rates & skills, and control lifecycle of client mandates."
        actions={
          <button type="button" className="adm-btn adm-btn-primary" onClick={openAdd}>
            + Create Requirement
          </button>
        }
      />

      <div className="adm-card">
        <div className="adm-toolbar">
          <input
            type="text"
            className="adm-input adm-search-input"
            placeholder="Search by title, ID, client, or skill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Closed">Closed</option>
          </select>
          <select className="adm-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="All">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </div>

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Requirement & Client</th>
                <th>Skills & Exp</th>
                <th>Location / Mode</th>
                <th>Rates & Model</th>
                <th>Recruiter & Join</th>
                <th>Priority / Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((req) => {
                const client = data.clients.find((c) => c.id === req.clientId)
                return (
                  <tr key={req.id}>
                    <td>
                      <div className="adm-cell-primary">{req.title}</div>
                      <div className="adm-cell-sub">
                        {req.id} · {client?.name || req.clientId} · {req.vacancies} vac.
                      </div>
                    </td>
                    <td>
                      <div className="adm-chip-row" style={{ marginBottom: 4 }}>
                        {req.mandatorySkills.slice(0, 3).map((s) => (
                          <Badge key={s} tone="info">{s}</Badge>
                        ))}
                        {req.mandatorySkills.length > 3 && (
                          <Badge>+{req.mandatorySkills.length - 3}</Badge>
                        )}
                      </div>
                      <div className="adm-cell-sub">
                        {req.experienceMin}–{req.experienceMax} yrs exp
                      </div>
                    </td>
                    <td>
                      <div>{req.location}</div>
                      <div className="adm-cell-sub">{req.workMode} · {req.contractDuration}</div>
                    </td>
                    <td>
                      <div>{formatINR(req.compMin)} – {formatINR(req.compMax)}</div>
                      <div className="adm-cell-sub">
                        {req.billingRate > 0 ? `Bill: ${formatINR(req.billingRate)}/mo · ` : ''}
                        {req.commercialModel}
                      </div>
                    </td>
                    <td>
                      <div>{req.assignedRecruiter}</div>
                      <div className="adm-cell-sub">Join: {formatDate(req.joiningDate)}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <Badge tone={statusTone(req.priority)}>{req.priority}</Badge>
                        <Badge tone={statusTone(req.status)}>
                          {req.status}{!req.approved ? ' (Unapproved)' : ''}
                        </Badge>
                      </div>
                    </td>
                    <td>
                      <div className="adm-actions-row">
                        {!req.approved && (
                          <button
                            type="button"
                            className="adm-btn adm-btn-success adm-btn-sm"
                            onClick={() => approveReq(req)}
                          >
                            Approve
                          </button>
                        )}
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary adm-btn-sm"
                          onClick={() => openEdit(req)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-ghost adm-btn-sm"
                          onClick={() => onNavigate('matching', req.id)}
                        >
                          Match
                        </button>
                        {req.status === 'Active' ? (
                          <button
                            type="button"
                            className="adm-btn adm-btn-ghost adm-btn-sm"
                            onClick={() => setReqStatus(req, 'Paused')}
                          >
                            Pause
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="adm-btn adm-btn-ghost adm-btn-sm"
                            onClick={() => setReqStatus(req, 'Active')}
                          >
                            Reopen
                          </button>
                        )}
                        {req.status !== 'Closed' && (
                          <button
                            type="button"
                            className="adm-btn adm-btn-danger adm-btn-sm"
                            onClick={() => setReqStatus(req, 'Closed')}
                          >
                            Close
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

      {modalOpen && (
        <Modal
          wide
          title={editingId ? `Edit Requirement (${editingId})` : 'Create Client Requirement'}
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" form="req-form" className="adm-btn adm-btn-primary">
                {editingId ? 'Save Changes' : 'Create Requirement'}
              </button>
            </>
          }
        >
          <form id="req-form" className="adm-form-grid" onSubmit={handleSave}>
            <div className="adm-form-field">
              <label className="adm-form-label">Client *</label>
              <select
                className="adm-select"
                required
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              >
                {data.clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Role / Title *</label>
              <input
                className="adm-input"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Job Description</label>
              <textarea
                className="adm-textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Mandatory Skills (comma-separated)</label>
              <input
                className="adm-input"
                placeholder="React, TypeScript, AWS"
                value={form.mandatorySkills}
                onChange={(e) => setForm({ ...form, mandatorySkills: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Preferred Skills (comma-separated)</label>
              <input
                className="adm-input"
                placeholder="Vite, Docker"
                value={form.preferredSkills}
                onChange={(e) => setForm({ ...form, preferredSkills: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Experience Min (yrs)</label>
              <input
                type="number"
                className="adm-input"
                min="0"
                value={form.experienceMin}
                onChange={(e) => setForm({ ...form, experienceMin: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Experience Max (yrs)</label>
              <input
                type="number"
                className="adm-input"
                min="0"
                value={form.experienceMax}
                onChange={(e) => setForm({ ...form, experienceMax: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Work Location</label>
              <input
                className="adm-input"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Work Mode</label>
              <select className="adm-select" value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value })}>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Contract Duration</label>
              <input
                className="adm-input"
                value={form.contractDuration}
                onChange={(e) => setForm({ ...form, contractDuration: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Commercial Model</label>
              <select className="adm-select" value={form.commercialModel} onChange={(e) => setForm({ ...form, commercialModel: e.target.value })}>
                <option value="C2H">C2H</option>
                <option value="Managed Staffing">Managed Staffing</option>
                <option value="Direct Hire">Direct Hire</option>
                <option value="T&M Contract">T&M Contract</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Candidate Comp Min (₹/mo)</label>
              <input
                type="number"
                className="adm-input"
                value={form.compMin}
                onChange={(e) => setForm({ ...form, compMin: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Candidate Comp Max (₹/mo)</label>
              <input
                type="number"
                className="adm-input"
                value={form.compMax}
                onChange={(e) => setForm({ ...form, compMax: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Client Billing Rate (₹/mo)</label>
              <input
                type="number"
                className="adm-input"
                value={form.billingRate}
                onChange={(e) => setForm({ ...form, billingRate: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Vacancies</label>
              <input
                type="number"
                className="adm-input"
                min="1"
                value={form.vacancies}
                onChange={(e) => setForm({ ...form, vacancies: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Target Joining Date</label>
              <input
                type="date"
                className="adm-input"
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Availability Expectation</label>
              <input
                className="adm-input"
                value={form.availability}
                onChange={(e) => setForm({ ...form, availability: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Priority</label>
              <select className="adm-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Assigned Recruiter</label>
              <select className="adm-select" value={form.assignedRecruiter} onChange={(e) => setForm({ ...form, assignedRecruiter: e.target.value })}>
                {recruiters.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
