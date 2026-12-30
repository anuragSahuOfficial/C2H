import { useState } from 'react'
import { Badge, Modal, PageHeader, statusTone } from '../../../admin/components/AdminUI'
import { useAdminData } from '../../../admin/context/AdminDataContext'
import { formatDate, formatINR, generateId } from '../../../admin/utils/formatters'
import { useOrgAuth } from '../../context/OrgAuthContext'

const EMPTY_FORM = {
  title: '',
  description: '',
  mandatorySkills: '',
  preferredSkills: '',
  experienceMin: 3,
  experienceMax: 7,
  location: '',
  workMode: 'Hybrid',
  contractDuration: '6 Months (C2H)',
  compMin: 110000,
  compMax: 170000,
  billingRate: 250000,
  vacancies: 1,
  joiningDate: '',
  availability: 'Immediate to 30 days',
  commercialModel: 'C2H',
  priority: 'High',
}

export function OrgRequirementsModule({ onNavigate }) {
  const { user } = useOrgAuth()
  const { data, updateCollection } = useAdminData()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const orgClient = data.clients.find((c) => c.id === user?.clientId)
  const myReqs = data.requirements.filter((r) => r.clientId === user?.clientId)

  const filtered = myReqs.filter((r) => {
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      r.mandatorySkills.some((s) => s.toLowerCase().includes(q))
    const matchStatus = statusFilter === 'All' || r.status === statusFilter
    return matchSearch && matchStatus
  })

  const openNew = () => {
    setEditingId(null)
    setForm({
      ...EMPTY_FORM,
      location: orgClient?.city || user?.city || 'Bengaluru',
      joiningDate: new Date(Date.now() + 21 * 86400000).toISOString().split('T')[0],
    })
    setModalOpen(true)
  }

  const openEdit = (req) => {
    setEditingId(req.id)
    setForm({
      title: req.title,
      description: req.description || '',
      mandatorySkills: (req.mandatorySkills || []).join(', '),
      preferredSkills: (req.preferredSkills || []).join(', '),
      experienceMin: req.experienceMin,
      experienceMax: req.experienceMax,
      location: req.location,
      workMode: req.workMode,
      contractDuration: req.contractDuration,
      compMin: req.compMin,
      compMax: req.compMax,
      billingRate: req.billingRate,
      vacancies: req.vacancies,
      joiningDate: req.joiningDate || '',
      availability: req.availability || '',
      commercialModel: req.commercialModel || 'C2H',
      priority: req.priority || 'High',
    })
    setModalOpen(true)
  }

  const handleSave = (e) => {
    e.preventDefault()
    const payload = {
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
    }

    if (editingId) {
      updateCollection(
        'requirements',
        (list) => list.map((r) => (r.id === editingId ? { ...r, ...payload } : r)),
        'Organisation Updated Requirement',
        `${orgClient?.name || user?.clientName} updated requirement ${editingId}: ${payload.title}.`,
        'Contract requirement updated.',
      )
    } else {
      const created = {
        id: generateId('REQ'),
        clientId: user?.clientId,
        ...payload,
        assignedRecruiter: orgClient?.accountManager || 'Meera Nair',
        status: 'Active',
        approved: false,
        createdAt: new Date().toISOString().split('T')[0],
      }
      updateCollection(
        'requirements',
        (list) => [created, ...list],
        'Contract Requirement Submitted',
        `${orgClient?.name || user?.clientName} submitted ${created.id}: ${created.title} for TalentBridge review.`,
        'Requirement submitted to TalentBridge for approval.',
        `New client requirement: ${created.title}`,
      )
    }
    setModalOpen(false)
  }

  const updateStatus = (req, status) => {
    updateCollection(
      'requirements',
      (list) => list.map((r) => (r.id === req.id ? { ...r, status } : r)),
      `Requirement ${status}`,
      `${orgClient?.name || user?.clientName} marked ${req.id} (${req.title}) as ${status}.`,
      `Requirement marked ${status}.`,
    )
  }

  const requestMoreCandidates = (req) => {
    updateCollection(
      'notifications',
      (list) => [
        {
          id: generateId('NOT'),
          title: `More candidates requested: ${req.id}`,
          detail: `${orgClient?.name || user?.clientName} requested additional screened candidates for ${req.title}.`,
          read: false,
          time: 'Just now',
        },
        ...list,
      ],
      'Requested More Candidates',
      `${orgClient?.name || user?.clientName} requested more candidates for ${req.id} (${req.title}).`,
      'Request sent to TalentBridge recruitment team.',
    )
  }

  return (
    <>
      <PageHeader
        title="Step 1 — Submit Contract Requirement"
        subtitle="Create and manage contract mandates. New requirements go directly to TalentBridge for review & approval (Step 2)."
        actions={
          <button type="button" className="adm-btn org-btn-primary" onClick={openNew}>
            + Submit Contract Requirement
          </button>
        }
      />

      <div className="adm-card">
        <div className="adm-toolbar">
          <input
            type="text"
            className="adm-input adm-search-input"
            placeholder="Search role title, ID, or skill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="adm-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Requirement</th>
                <th>Skills & Experience</th>
                <th>Budget / Terms</th>
                <th>TalentBridge Review</th>
                <th>Submitted Candidates</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="adm-empty">
                      No matching contract requirements found.
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((req) => {
                  const subCount = data.submissions.filter(
                    (s) => s.requirementId === req.id && s.clientId === user?.clientId,
                  ).length
                  return (
                    <tr key={req.id}>
                      <td>
                        <div className="adm-cell-primary">{req.title}</div>
                        <div className="adm-cell-sub">
                          {req.id} · {req.location} ({req.workMode}) · {req.vacancies} seat{req.vacancies > 1 ? 's' : ''}
                        </div>
                        <div className="adm-cell-sub">
                          Joining: {formatDate(req.joiningDate)} · Priority: {req.priority}
                        </div>
                      </td>
                      <td style={{ maxWidth: 230 }}>
                        <div className="adm-chip-row">
                          {(req.mandatorySkills || []).slice(0, 4).map((skill) => (
                            <Badge key={skill} tone="info">{skill}</Badge>
                          ))}
                        </div>
                        <div className="adm-cell-sub" style={{ marginTop: 4 }}>
                          {req.experienceMin}–{req.experienceMax} yrs · {req.contractDuration}
                        </div>
                      </td>
                      <td>
                        <div className="adm-cell-primary">
                          {req.billingRate > 0 ? `${formatINR(req.billingRate)}/mo bill` : 'Direct Hire'}
                        </div>
                        <div className="adm-cell-sub">
                          {req.commercialModel} · Range {formatINR(req.compMin)}–{formatINR(req.compMax)}
                        </div>
                      </td>
                      <td>
                        <Badge tone={req.approved ? 'success' : 'warning'}>
                          {req.approved ? 'Approved (Sourcing)' : 'Pending Review'}
                        </Badge>
                        <div className="adm-cell-sub" style={{ marginTop: 3 }}>
                          Recruiter: {req.assignedRecruiter || 'Unassigned'}
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="adm-btn-link"
                          onClick={() => onNavigate('candidates')}
                        >
                          {subCount} recommended →
                        </button>
                      </td>
                      <td>
                        <Badge tone={statusTone(req.status)}>{req.status}</Badge>
                      </td>
                      <td>
                        <div className="adm-actions-row">
                          <button
                            type="button"
                            className="adm-btn adm-btn-secondary adm-btn-sm"
                            onClick={() => openEdit(req)}
                          >
                            Edit
                          </button>
                          {req.status === 'Active' && (
                            <>
                              <button
                                type="button"
                                className="adm-btn adm-btn-ghost adm-btn-sm"
                                onClick={() => requestMoreCandidates(req)}
                              >
                                Request More
                              </button>
                              <button
                                type="button"
                                className="adm-btn adm-btn-ghost adm-btn-sm"
                                onClick={() => updateStatus(req, 'Paused')}
                              >
                                Pause
                              </button>
                            </>
                          )}
                          {req.status === 'Paused' && (
                            <button
                              type="button"
                              className="adm-btn adm-btn-secondary adm-btn-sm"
                              onClick={() => updateStatus(req, 'Active')}
                            >
                              Resume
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

      {modalOpen && (
        <Modal
          title={editingId ? `Edit Requirement (${editingId})` : 'Submit New Contract Requirement'}
          wide
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button
                type="button"
                className="adm-btn adm-btn-secondary"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" form="org-req-form" className="adm-btn org-btn-primary">
                {editingId ? 'Save Changes' : 'Submit to TalentBridge'}
              </button>
            </>
          }
        >
          <form id="org-req-form" className="adm-form-grid" onSubmit={handleSave}>
            <div className="adm-form-field full">
              <label className="adm-form-label">Role Title *</label>
              <input
                className="adm-input"
                required
                placeholder="e.g., Senior React Developer (C2H)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Requirement Description</label>
              <textarea
                className="adm-textarea"
                placeholder="Describe responsibilities, team context, and key deliverables..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Mandatory Skills (comma-separated) *</label>
              <input
                className="adm-input"
                required
                placeholder="React, TypeScript, AWS"
                value={form.mandatorySkills}
                onChange={(e) => setForm({ ...form, mandatorySkills: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Preferred Skills (comma-separated)</label>
              <input
                className="adm-input"
                placeholder="Vite, Docker, Redis"
                value={form.preferredSkills}
                onChange={(e) => setForm({ ...form, preferredSkills: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Min Experience (yrs)</label>
              <input
                type="number"
                min="0"
                className="adm-input"
                value={form.experienceMin}
                onChange={(e) => setForm({ ...form, experienceMin: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Max Experience (yrs)</label>
              <input
                type="number"
                min="0"
                className="adm-input"
                value={form.experienceMax}
                onChange={(e) => setForm({ ...form, experienceMax: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Location</label>
              <input
                className="adm-input"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Work Mode</label>
              <select
                className="adm-select"
                value={form.workMode}
                onChange={(e) => setForm({ ...form, workMode: e.target.value })}
              >
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Commercial Model</label>
              <select
                className="adm-select"
                value={form.commercialModel}
                onChange={(e) => setForm({ ...form, commercialModel: e.target.value })}
              >
                <option value="C2H">C2H</option>
                <option value="Managed Staffing">Managed Staffing</option>
                <option value="Direct Hire">Direct Hire</option>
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
              <label className="adm-form-label">Min Monthly Budget (₹)</label>
              <input
                type="number"
                min="0"
                className="adm-input"
                value={form.compMin}
                onChange={(e) => setForm({ ...form, compMin: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Max Monthly Budget (₹)</label>
              <input
                type="number"
                min="0"
                className="adm-input"
                value={form.compMax}
                onChange={(e) => setForm({ ...form, compMax: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Expected Billing Rate (₹/mo)</label>
              <input
                type="number"
                min="0"
                className="adm-input"
                value={form.billingRate}
                onChange={(e) => setForm({ ...form, billingRate: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Vacancies</label>
              <input
                type="number"
                min="1"
                className="adm-input"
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
              <label className="adm-form-label">Priority</label>
              <select
                className="adm-select"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
