import { useState } from 'react'
import { downloadResumeFromS3, isS3Configured } from '../../../user/services/s3UploadService'
import { Badge, Drawer, Modal, PageHeader, Tabs, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { useAdminAuth } from '../../context/AuthContext'
import { formatDate, formatINR, generateId } from '../../utils/formatters'
import { findDuplicateCandidates } from '../../utils/matchingEngine'
import {
  getCandidateRoleBucket,
  getCandidateSubCategory,
  ROLE_BADGE_TONES,
  ROLE_LABELS,
  ROLE_SUBCATEGORIES,
} from '../../utils/roleBuckets'

const EMPTY_CANDIDATE = {
  fullName: '',
  email: '',
  phone: '',
  location: 'Bengaluru',
  experienceYears: 4,
  skills: '',
  expectedMonthlyRate: 140000,
  availability: '30 days',
  noticePeriodDays: 30,
  currentRole: '',
  roleCategory: 'developer',
  source: 'Direct Portal',
  vendorId: '',
  resumeFileName: '',
}

export function CandidatesModule({ initialRoleFilter = 'All', initialCategoryFilter = 'All' }) {
  const { data, updateCollection, notify, syncResumesFromS3, isSyncingS3 } = useAdminData()
  const { user } = useAdminAuth()
  const [roleFilter, setRoleFilter] = useState(initialRoleFilter)
  const [categoryFilter, setCategoryFilter] = useState(initialCategoryFilter)
  const [search, setSearch] = useState('')
  const [skillFilter, setSkillFilter] = useState('')
  const [locationFilter, setLocationFilter] = useState('All')
  const [minExp, setMinExp] = useState('')
  const [maxComp, setMaxComp] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('All')
  const [maxNotice, setMaxNotice] = useState('')
  const [onlyDuplicates, setOnlyDuplicates] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [drawerTab, setDrawerTab] = useState('overview')
  const [noteText, setNoteText] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_CANDIDATE)

  const duplicateInfo = findDuplicateCandidates(data.candidates)
  const locations = Array.from(new Set(data.candidates.map((c) => c.location))).filter(Boolean)

  const roleCounts = {
    data: data.candidates.filter((c) => getCandidateRoleBucket(c) === 'data').length,
    devops: data.candidates.filter((c) => getCandidateRoleBucket(c) === 'devops').length,
    developer: data.candidates.filter((c) => getCandidateRoleBucket(c) === 'developer').length,
  }

  const filtered = data.candidates.filter((c) => {
    const q = search.toLowerCase()
    const bucket = getCandidateRoleBucket(c)
    const matchRole = roleFilter === 'All' || bucket === roleFilter
    const matchCategory =
      categoryFilter === 'All' ||
      roleFilter === 'All' ||
      getCandidateSubCategory(c, bucket) === categoryFilter
    const matchSearch =
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q) ||
      (c.currentRole || '').toLowerCase().includes(q) ||
      (ROLE_LABELS[bucket] || '').toLowerCase().includes(q) ||
      (c.skills || []).some((s) => s.toLowerCase().includes(q))

    const matchSkill =
      !skillFilter ||
      (c.skills || []).some((s) => s.toLowerCase().includes(skillFilter.toLowerCase()))
    const matchLoc = locationFilter === 'All' || c.location === locationFilter
    const matchExp = !minExp || Number(c.experienceYears) >= Number(minExp)
    const matchComp = !maxComp || Number(c.expectedMonthlyRate) <= Number(maxComp)
    const matchAvail = availabilityFilter === 'All' || c.availability === availabilityFilter
    const matchNotice = !maxNotice || Number(c.noticePeriodDays) <= Number(maxNotice)
    const matchDup = !onlyDuplicates || duplicateInfo.duplicateIds.has(c.id)

    return matchRole && matchCategory && matchSearch && matchSkill && matchLoc && matchExp && matchComp && matchAvail && matchNotice && matchDup
  })

  const selectedCandidate = data.candidates.find((c) => c.id === selectedId) || null

  const handleAddCandidate = (e) => {
    e.preventDefault()
    const created = {
      id: generateId('CAN'),
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
      experienceYears: Number(form.experienceYears) || 0,
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
      expectedMonthlyRate: Number(form.expectedMonthlyRate) || 0,
      availability: form.availability,
      noticePeriodDays: Number(form.noticePeriodDays) || 0,
      currentRole: form.currentRole.trim() || `${ROLE_LABELS[form.roleCategory] || 'Developer'}`,
      roleCategory: form.roleCategory || 'developer',
      source: form.vendorId ? 'Vendor' : form.source,
      vendorId: form.vendorId || null,
      status: 'Awaiting Screening',
      resumeFileName: form.resumeFileName.trim() || `${form.fullName.toLowerCase().replace(/\s+/g, '-')}-resume.docx`,
      resumeS3Key: `resumes/${form.roleCategory || 'developer'}/${Date.now()}-${form.fullName.toLowerCase().replace(/\s+/g, '-')}.docx`,
      consent: {
        profileStorage: true,
        clientSharing: true,
        backgroundCheck: false,
        updatedAt: new Date().toISOString().split('T')[0],
      },
      notes: [],
      applicationHistory: [],
      createdAt: new Date().toISOString().split('T')[0],
    }

    updateCollection(
      'candidates',
      (list) => [created, ...list],
      'Candidate Added',
      `Added candidate ${created.fullName} (${created.id}).`,
      'Candidate added to database.',
    )
    setAddOpen(false)
    setForm(EMPTY_CANDIDATE)
  }

  const addNote = (e) => {
    e.preventDefault()
    if (!noteText.trim() || !selectedCandidate) return
    const note = {
      id: generateId('N'),
      author: user?.name || 'Admin',
      text: noteText.trim(),
      date: new Date().toISOString().split('T')[0],
    }
    updateCollection(
      'candidates',
      (list) =>
        list.map((c) =>
          c.id === selectedCandidate.id ? { ...c, notes: [note, ...(c.notes || [])] } : c,
        ),
      'Candidate Note Added',
      `Added internal note for ${selectedCandidate.fullName}.`,
      'Internal note saved.',
    )
    setNoteText('')
  }

  const toggleConsent = (candidateId, key) => {
    updateCollection(
      'candidates',
      (list) =>
        list.map((c) =>
          c.id === candidateId
            ? {
                ...c,
                consent: {
                  ...c.consent,
                  [key]: !c.consent?.[key],
                  updatedAt: new Date().toISOString().split('T')[0],
                },
              }
            : c,
        ),
      'Candidate Consent Updated',
      `Updated ${key} consent permission for ${candidateId}.`,
      'Consent preference saved.',
    )
  }

  return (
    <>
      <PageHeader
        title="Candidate Database"
        subtitle="Advanced search, filters, duplicate profile detection, resumes, internal notes, and consent management."
        actions={
          <>
            <button
              type="button"
              className="adm-btn adm-btn-secondary"
              disabled={isSyncingS3}
              onClick={() => syncResumesFromS3()}
            >
              {isSyncingS3 ? 'Syncing S3...' : 'Sync from S3'}
            </button>
            <button type="button" className="adm-btn adm-btn-primary" onClick={() => setAddOpen(true)}>
              + Add Candidate
            </button>
          </>
        }
      />

      <Tabs
        active={roleFilter}
        onChange={(nextRole) => {
          setRoleFilter(nextRole)
          setCategoryFilter('All')
        }}
        tabs={[
          { id: 'All', label: `All Roles (${data.candidates.length})` },
          { id: 'data', label: `Data (${roleCounts.data})` },
          { id: 'devops', label: `DevOps (${roleCounts.devops})` },
          { id: 'developer', label: `Developer (${roleCounts.developer})` },
        ]}
      />

      {duplicateInfo.groups.length > 0 && (
        <div className="adm-inline-alert">
          <div>
            <strong>Duplicate profile alert:</strong> {duplicateInfo.groups.length} group(s) detected (
            {duplicateInfo.groups.map((g) => g.reason).join(' · ')})
          </div>
          <button
            type="button"
            className="adm-btn adm-btn-secondary adm-btn-sm"
            onClick={() => setOnlyDuplicates((v) => !v)}
          >
            {onlyDuplicates ? 'Show All Candidates' : 'Filter Duplicates Only'}
          </button>
        </div>
      )}

      <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="adm-toolbar">
          {roleFilter !== 'All' && ROLE_SUBCATEGORIES[roleFilter] && (
            <select
              className="adm-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All {ROLE_LABELS[roleFilter]} Categories</option>
              {ROLE_SUBCATEGORIES[roleFilter].map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          )}
          <input
            type="text"
            className="adm-input adm-search-input"
            placeholder="Search name, email, role, ID, skill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <input
            type="text"
            className="adm-input"
            placeholder="Filter by skill (e.g. React)"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
          />
          <select className="adm-select" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
            <option value="All">All Locations</option>
            {locations.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select className="adm-select" value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)}>
            <option value="All">Any Availability</option>
            <option value="Immediate">Immediate</option>
            <option value="15 days">15 days</option>
            <option value="30 days">30 days</option>
            <option value="60 days">60 days</option>
          </select>
        </div>
        <div className="adm-toolbar">
          <input
            type="number"
            className="adm-input"
            placeholder="Min Exp (yrs)"
            value={minExp}
            onChange={(e) => setMinExp(e.target.value)}
          />
          <input
            type="number"
            className="adm-input"
            placeholder="Max Expected Comp (₹)"
            value={maxComp}
            onChange={(e) => setMaxComp(e.target.value)}
          />
          <input
            type="number"
            className="adm-input"
            placeholder="Max Notice (days)"
            value={maxNotice}
            onChange={(e) => setMaxNotice(e.target.value)}
          />
          <button
            type="button"
            className="adm-btn adm-btn-ghost adm-btn-sm"
            onClick={() => {
              setSearch('')
              setSkillFilter('')
              setLocationFilter('All')
              setAvailabilityFilter('All')
              setMinExp('')
              setMaxComp('')
              setMaxNotice('')
              setOnlyDuplicates(false)
              setRoleFilter('All')
            }}
          >
            Reset Filters
          </button>
        </div>
      </div>

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Skills & Exp</th>
                <th>Location / Notice</th>
                <th>Expected Comp</th>
                <th>Source / Consent</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const isDup = duplicateInfo.duplicateIds.has(c.id)
                const vendor = c.vendorId ? data.vendors.find((v) => v.id === c.vendorId) : null
                const bucket = getCandidateRoleBucket(c)
                return (
                  <tr key={c.id}>
                    <td>
                      <div className="adm-cell-primary">
                        {c.fullName}{' '}
                        <Badge tone={ROLE_BADGE_TONES[bucket]}>{ROLE_LABELS[bucket]}</Badge>{' '}
                        {isDup && <Badge tone="danger">Duplicate</Badge>}
                      </div>
                      <div className="adm-cell-sub">{c.id} · {c.email}</div>
                    </td>
                    <td>
                      <div className="adm-chip-row" style={{ marginBottom: 4 }}>
                        {(c.skills || []).slice(0, 3).map((s) => (
                          <Badge key={s} tone="info">{s}</Badge>
                        ))}
                        {(c.skills || []).length > 3 && <Badge>+{c.skills.length - 3}</Badge>}
                      </div>
                      <div className="adm-cell-sub">{c.experienceYears} yrs · {c.currentRole}</div>
                    </td>
                    <td>
                      <div>{c.location}</div>
                      <div className="adm-cell-sub">{c.noticePeriodDays === 0 ? 'Immediate' : `${c.noticePeriodDays} days`}</div>
                    </td>
                    <td>{c.expectedMonthlyRate ? `${formatINR(c.expectedMonthlyRate)}/mo` : '—'}</td>
                    <td>
                      <div>{vendor ? vendor.name : c.source}</div>
                      <div className="adm-cell-sub">
                        Sharing: {c.consent?.clientSharing ? 'Permitted' : 'Restricted'}
                      </div>
                    </td>
                    <td>
                      <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary adm-btn-sm"
                        onClick={() => {
                          setSelectedId(c.id)
                          setDrawerTab('overview')
                        }}
                      >
                        View Profile
                      </button>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="adm-empty">
                    No candidates match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCandidate && (
        <Drawer
          title={`${selectedCandidate.fullName} (${selectedCandidate.id})`}
          onClose={() => setSelectedId(null)}
        >
          <Tabs
            active={drawerTab}
            onChange={setDrawerTab}
            tabs={[
              { id: 'overview', label: 'Overview & Resume' },
              { id: 'history', label: 'History' },
              { id: 'notes', label: `Notes (${selectedCandidate.notes?.length || 0})` },
              { id: 'consent', label: 'Consent' },
            ]}
          />

          {drawerTab === 'overview' && (
            <>
              <div className="adm-card">
                <div className="adm-form-grid" style={{ fontSize: 13 }}>
                  <div><strong>Email:</strong> {selectedCandidate.email}</div>
                  <div><strong>Phone:</strong> {selectedCandidate.phone || '—'}</div>
                  <div><strong>Location:</strong> {selectedCandidate.location}</div>
                  <div><strong>Experience:</strong> {selectedCandidate.experienceYears} years</div>
                  <div><strong>Notice Period:</strong> {selectedCandidate.noticePeriodDays} days</div>
                  <div><strong>Expected Comp:</strong> {selectedCandidate.expectedMonthlyRate ? `${formatINR(selectedCandidate.expectedMonthlyRate)}/mo` : 'Not set'}</div>
                </div>
                <div style={{ marginTop: 12 }}>
                  <div className="adm-form-label" style={{ marginBottom: 6 }}>Technical Skills</div>
                  <div className="adm-chip-row">
                    {(selectedCandidate.skills || []).length === 0 ? (
                      <span className="adm-cell-sub">No skills tagged yet.</span>
                    ) : (
                      selectedCandidate.skills.map((s) => <Badge key={s} tone="info">{s}</Badge>)
                    )}
                  </div>
                </div>
              </div>

              <div className="adm-card">
                <div className="adm-card-head" style={{ marginBottom: 8 }}>
                  <div>
                    <div className="adm-card-title">Resume Document</div>
                    <div className="adm-card-sub">{selectedCandidate.resumeFileName}</div>
                  </div>
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary adm-btn-sm"
                    onClick={async () => {
                      if (!isS3Configured) {
                        notify(
                          `Preview mode — S3 object key: ${selectedCandidate.resumeS3Key}`,
                          'info',
                        )
                        return
                      }
                      try {
                        await downloadResumeFromS3(
                          selectedCandidate.resumeS3Key,
                          selectedCandidate.resumeFileName,
                        )
                        notify(`Downloading ${selectedCandidate.resumeFileName}`)
                      } catch (err) {
                        notify(
                          err instanceof Error ? err.message : 'Failed to download resume from S3.',
                          'error',
                        )
                      }
                    }}
                  >
                    {isS3Configured ? 'Download from S3' : 'View Resume'}
                  </button>
                </div>
                <div className="adm-summary-pre" style={{ fontSize: 11.5 }}>
                  S3 Key: {selectedCandidate.resumeS3Key || 'Not uploaded'}
                </div>
              </div>
            </>
          )}

          {drawerTab === 'history' && (
            <>
              <div className="adm-card">
                <div className="adm-card-title" style={{ marginBottom: 8 }}>Application History</div>
                {(selectedCandidate.applicationHistory || []).length === 0 ? (
                  <div className="adm-cell-sub">No applications recorded.</div>
                ) : (
                  selectedCandidate.applicationHistory.map((h, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border-default)', fontSize: 13 }}>
                      <span>{h.reqId} — {h.stage}</span>
                      <span className="adm-cell-sub">{formatDate(h.appliedAt)}</span>
                    </div>
                  ))
                )}
              </div>
              <div className="adm-card">
                <div className="adm-card-title" style={{ marginBottom: 8 }}>Screening History</div>
                {data.screenings.filter((s) => s.candidateId === selectedCandidate.id).length === 0 ? (
                  <div className="adm-cell-sub">No technical screenings yet.</div>
                ) : (
                  data.screenings
                    .filter((s) => s.candidateId === selectedCandidate.id)
                    .map((s) => (
                      <div key={s.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-default)', fontSize: 13 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <strong>{s.id} · {s.screenerName}</strong>
                          <Badge tone={statusTone(s.decision)}>{s.decision}</Badge>
                        </div>
                        <div className="adm-cell-sub">
                          Tech: {s.technicalScore}/100 · Comm: {s.communicationScore}/100 · {s.feedback || 'Pending feedback'}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </>
          )}

          {drawerTab === 'notes' && (
            <div className="adm-card">
              <form onSubmit={addNote} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                <textarea
                  className="adm-textarea"
                  placeholder="Add an internal recruiter note..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
                <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm" style={{ alignSelf: 'flex-start' }}>
                  Save Note
                </button>
              </form>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(selectedCandidate.notes || []).map((n) => (
                  <div key={n.id} style={{ padding: 10, background: 'var(--bg-subtle)', borderRadius: 8, fontSize: 13 }}>
                    <div style={{ fontWeight: 600 }}>{n.author} <span className="adm-cell-sub">· {formatDate(n.date)}</span></div>
                    <div style={{ marginTop: 3 }}>{n.text}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {drawerTab === 'consent' && (
            <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="adm-card-title">Consent & Data-Sharing Permissions</div>
              {[
                ['profileStorage', 'Candidate consents to profile & resume storage in S3'],
                ['clientSharing', 'Candidate consents to sharing profile with matched clients'],
                ['backgroundCheck', 'Candidate consents to background verification (BGV)'],
              ].map(([key, label]) => (
                <label className="adm-switch" key={key}>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedCandidate.consent?.[key])}
                    onChange={() => toggleConsent(selectedCandidate.id, key)}
                  />
                  <span>{label}</span>
                </label>
              ))}
              <div className="adm-cell-sub">
                Last updated: {formatDate(selectedCandidate.consent?.updatedAt)}
              </div>
            </div>
          )}
        </Drawer>
      )}

      {addOpen && (
        <Modal
          title="Register New Candidate"
          onClose={() => setAddOpen(false)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setAddOpen(false)}>Cancel</button>
              <button type="submit" form="cand-form" className="adm-btn adm-btn-primary">Add Candidate</button>
            </>
          }
        >
          <form id="cand-form" className="adm-form-grid" onSubmit={handleAddCandidate}>
            <div className="adm-form-field">
              <label className="adm-form-label">Full Name *</label>
              <input className="adm-input" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Email *</label>
              <input type="email" className="adm-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Phone</label>
              <input className="adm-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Location</label>
              <input className="adm-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Role Category *</label>
              <select className="adm-select" value={form.roleCategory} onChange={(e) => setForm({ ...form, roleCategory: e.target.value })}>
                <option value="data">Data</option>
                <option value="devops">DevOps</option>
                <option value="developer">Developer</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Current Role / Title</label>
              <input className="adm-input" value={form.currentRole} onChange={(e) => setForm({ ...form, currentRole: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Experience (years)</label>
              <input type="number" className="adm-input" min="0" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Skills (comma-separated)</label>
              <input className="adm-input" placeholder="React, TypeScript, Node.js" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Expected Monthly Comp (₹)</label>
              <input type="number" className="adm-input" value={form.expectedMonthlyRate} onChange={(e) => setForm({ ...form, expectedMonthlyRate: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Notice Period (days)</label>
              <input type="number" className="adm-input" min="0" value={form.noticePeriodDays} onChange={(e) => setForm({ ...form, noticePeriodDays: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Vendor Source (optional)</label>
              <select className="adm-select" value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })}>
                <option value="">Direct Portal / Internal</option>
                {data.vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Resume Filename</label>
              <input className="adm-input" placeholder="candidate-resume.docx" value={form.resumeFileName} onChange={(e) => setForm({ ...form, resumeFileName: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
