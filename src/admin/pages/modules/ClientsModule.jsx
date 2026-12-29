import { useState } from 'react'
import { Badge, Drawer, Modal, PageHeader, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { formatDate, generateId } from '../../utils/formatters'

const EMPTY_CLIENT = {
  name: '',
  industry: '',
  city: '',
  website: '',
  accountManager: 'Rohan Kulkarni',
  agreementStatus: 'Draft Commercial Terms',
  commissionRate: 12,
  billingCycle: 'Net 30',
  gstNumber: '',
  status: 'Active',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  contactTitle: '',
}

export function ClientsModule() {
  const { data, updateCollection } = useAdminData()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_CLIENT)
  const [selectedClientId, setSelectedClientId] = useState(null)
  const [newContact, setNewContact] = useState({ name: '', email: '', phone: '', title: '' })

  const managers = data.users.map((u) => u.name)

  const filtered = data.clients.filter((c) => {
    const q = search.toLowerCase()
    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.industry.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.accountManager.toLowerCase().includes(q)
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const selectedClient = data.clients.find((c) => c.id === selectedClientId) || null

  const openAdd = () => {
    setEditingId(null)
    setForm(EMPTY_CLIENT)
    setModalOpen(true)
  }

  const openEdit = (client) => {
    setEditingId(client.id)
    setForm({
      ...EMPTY_CLIENT,
      ...client,
    })
    setModalOpen(true)
  }

  const handleSave = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return

    if (editingId) {
      updateCollection(
        'clients',
        (list) =>
          list.map((c) =>
            c.id === editingId
              ? {
                  ...c,
                  name: form.name.trim(),
                  industry: form.industry.trim(),
                  city: form.city.trim(),
                  website: form.website.trim(),
                  accountManager: form.accountManager,
                  agreementStatus: form.agreementStatus,
                  commissionRate: Number(form.commissionRate) || 0,
                  billingCycle: form.billingCycle,
                  gstNumber: form.gstNumber.trim(),
                  status: form.status,
                }
              : c,
          ),
        'Client Updated',
        `Updated profile and commercial terms for ${form.name}.`,
        'Client profile updated.',
      )
    } else {
      const client = {
        id: generateId('CL'),
        name: form.name.trim(),
        industry: form.industry.trim() || 'Technology',
        city: form.city.trim() || 'Bengaluru',
        website: form.website.trim(),
        status: form.status,
        verified: false,
        accountManager: form.accountManager,
        agreementStatus: form.agreementStatus,
        commissionRate: Number(form.commissionRate) || 12,
        billingCycle: form.billingCycle,
        gstNumber: form.gstNumber.trim(),
        portalAccess: {
          viewSubmissions: true,
          scheduleInterviews: true,
          downloadResumes: false,
          viewRates: false,
        },
        contacts: form.contactName
          ? [
              {
                name: form.contactName,
                email: form.contactEmail,
                phone: form.contactPhone,
                title: form.contactTitle || 'Hiring Contact',
              },
            ]
          : [],
        hiringHistory: [],
        createdAt: new Date().toISOString().split('T')[0],
      }
      updateCollection(
        'clients',
        (list) => [client, ...list],
        'Client Added',
        `Added new client organisation: ${client.name}.`,
        'Client added successfully.',
      )
    }
    setModalOpen(false)
  }

  const toggleVerify = (client) => {
    updateCollection(
      'clients',
      (list) =>
        list.map((c) => (c.id === client.id ? { ...c, verified: !c.verified } : c)),
      client.verified ? 'Client Unverified' : 'Client Verified',
      `${client.verified ? 'Removed verification' : 'Verified organisation'} for ${client.name}.`,
      `${client.name} ${client.verified ? 'marked unverified' : 'verified'}.`,
    )
  }

  const togglePermission = (clientId, permKey) => {
    updateCollection(
      'clients',
      (list) =>
        list.map((c) =>
          c.id === clientId
            ? {
                ...c,
                portalAccess: { ...c.portalAccess, [permKey]: !c.portalAccess[permKey] },
              }
            : c,
        ),
      'Client Permissions Updated',
      `Toggled ${permKey} permission for client ${clientId}.`,
      'Client access permission updated.',
    )
  }

  const addContact = (e) => {
    e.preventDefault()
    if (!newContact.name.trim() || !selectedClient) return
    updateCollection(
      'clients',
      (list) =>
        list.map((c) =>
          c.id === selectedClient.id
            ? { ...c, contacts: [...c.contacts, { ...newContact }] }
            : c,
        ),
      'Client Contact Added',
      `Added contact ${newContact.name} to ${selectedClient.name}.`,
      'Contact added.',
    )
    setNewContact({ name: '', email: '', phone: '', title: '' })
  }

  const removeContact = (clientId, idx) => {
    updateCollection(
      'clients',
      (list) =>
        list.map((c) =>
          c.id === clientId
            ? { ...c, contacts: c.contacts.filter((_, i) => i !== idx) }
            : c,
        ),
      'Client Contact Removed',
      `Removed a contact from client ${clientId}.`,
      'Contact removed.',
    )
  }

  return (
    <>
      <PageHeader
        title="Client Management"
        subtitle="Manage client organisations, verification, contacts, agreements, hiring history, and portal permissions."
        actions={
          <button type="button" className="adm-btn adm-btn-primary" onClick={openAdd}>
            + Add Client
          </button>
        }
      />

      <div className="adm-card">
        <div className="adm-toolbar">
          <input
            type="text"
            className="adm-input adm-search-input"
            placeholder="Search clients by name, industry, city, manager..."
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
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Organisation</th>
                <th>Account Manager</th>
                <th>Commercial Terms</th>
                <th>Requirements</th>
                <th>Verification</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((client) => {
                const reqCount = data.requirements.filter((r) => r.clientId === client.id).length
                return (
                  <tr key={client.id}>
                    <td>
                      <div className="adm-cell-primary">{client.name}</div>
                      <div className="adm-cell-sub">
                        {client.id} · {client.industry} · {client.city}
                      </div>
                    </td>
                    <td>{client.accountManager}</td>
                    <td>
                      <div>{client.commissionRate}% · {client.billingCycle}</div>
                      <div className="adm-cell-sub">{client.agreementStatus}</div>
                    </td>
                    <td>{reqCount} req(s)</td>
                    <td>
                      <Badge tone={client.verified ? 'success' : 'warning'}>
                        {client.verified ? 'Verified' : 'Pending'}
                      </Badge>
                    </td>
                    <td>
                      <Badge tone={statusTone(client.status)}>{client.status}</Badge>
                    </td>
                    <td>
                      <div className="adm-actions-row">
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary adm-btn-sm"
                          onClick={() => setSelectedClientId(client.id)}
                        >
                          Manage
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-ghost adm-btn-sm"
                          onClick={() => openEdit(client)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-ghost adm-btn-sm"
                          onClick={() => toggleVerify(client)}
                        >
                          {client.verified ? 'Unverify' : 'Verify'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="adm-empty">
                    No clients match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <Modal
          title={editingId ? 'Edit Client Profile' : 'Add New Client'}
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" form="client-form" className="adm-btn adm-btn-primary">
                {editingId ? 'Save Changes' : 'Create Client'}
              </button>
            </>
          }
        >
          <form id="client-form" className="adm-form-grid" onSubmit={handleSave}>
            <div className="adm-form-field">
              <label className="adm-form-label">Organisation Name *</label>
              <input
                className="adm-input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Industry</label>
              <input
                className="adm-input"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">City</label>
              <input
                className="adm-input"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Account Manager</label>
              <select
                className="adm-select"
                value={form.accountManager}
                onChange={(e) => setForm({ ...form, accountManager: e.target.value })}
              >
                {managers.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Commission Rate (%)</label>
              <input
                type="number"
                className="adm-input"
                min="0"
                max="50"
                value={form.commissionRate}
                onChange={(e) => setForm({ ...form, commissionRate: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Billing Cycle</label>
              <select
                className="adm-select"
                value={form.billingCycle}
                onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
              >
                <option value="Net 15">Net 15</option>
                <option value="Net 30">Net 30</option>
                <option value="Net 45">Net 45</option>
                <option value="Net 60">Net 60</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Agreement Status</label>
              <input
                className="adm-input"
                value={form.agreementStatus}
                onChange={(e) => setForm({ ...form, agreementStatus: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">GST / Tax ID</label>
              <input
                className="adm-input"
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Status</label>
              <select
                className="adm-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Website</label>
              <input
                className="adm-input"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
            </div>

            {!editingId && (
              <>
                <div className="adm-form-field">
                  <label className="adm-form-label">Primary Contact Name</label>
                  <input
                    className="adm-input"
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  />
                </div>
                <div className="adm-form-field">
                  <label className="adm-form-label">Primary Contact Email</label>
                  <input
                    type="email"
                    className="adm-input"
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  />
                </div>
              </>
            )}
          </form>
        </Modal>
      )}

      {selectedClient && (
        <Drawer
          title={`${selectedClient.name} — Client Details`}
          onClose={() => setSelectedClientId(null)}
        >
          <div className="adm-chip-row">
            <Badge tone={selectedClient.verified ? 'success' : 'warning'}>
              {selectedClient.verified ? 'Verified Organisation' : 'Pending Verification'}
            </Badge>
            <Badge tone={statusTone(selectedClient.status)}>{selectedClient.status}</Badge>
            <Badge tone="info">AM: {selectedClient.accountManager}</Badge>
          </div>

          <div className="adm-card">
            <div className="adm-card-title" style={{ marginBottom: 8 }}>
              Agreements & Commercial Terms
            </div>
            <div className="adm-form-grid" style={{ fontSize: 13 }}>
              <div><strong>Agreement:</strong> {selectedClient.agreementStatus}</div>
              <div><strong>Commission:</strong> {selectedClient.commissionRate}%</div>
              <div><strong>Billing Cycle:</strong> {selectedClient.billingCycle}</div>
              <div><strong>GSTIN:</strong> {selectedClient.gstNumber || '—'}</div>
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-title" style={{ marginBottom: 10 }}>
              Client Contacts ({selectedClient.contacts.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
              {selectedClient.contacts.map((ct, idx) => (
                <div
                  key={`${ct.email}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    background: 'var(--bg-subtle)',
                    borderRadius: 8,
                    fontSize: 12.5,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{ct.name} · {ct.title}</div>
                    <div className="adm-cell-sub">{ct.email} {ct.phone ? `· ${ct.phone}` : ''}</div>
                  </div>
                  <button
                    type="button"
                    className="adm-btn adm-btn-danger adm-btn-sm"
                    onClick={() => removeContact(selectedClient.id, idx)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <form className="adm-form-grid" onSubmit={addContact}>
              <input
                className="adm-input"
                placeholder="Contact name"
                value={newContact.name}
                onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                required
              />
              <input
                className="adm-input"
                placeholder="Title"
                value={newContact.title}
                onChange={(e) => setNewContact({ ...newContact, title: e.target.value })}
              />
              <input
                className="adm-input"
                placeholder="Email"
                value={newContact.email}
                onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
              />
              <input
                className="adm-input"
                placeholder="Phone"
                value={newContact.phone}
                onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
              />
              <div className="adm-form-field full">
                <button type="submit" className="adm-btn adm-btn-secondary adm-btn-sm">
                  + Add Contact
                </button>
              </div>
            </form>
          </div>

          <div className="adm-card">
            <div className="adm-card-title" style={{ marginBottom: 8 }}>
              Portal Access & Permissions
            </div>
            <div className="adm-form-grid">
              {[
                ['viewSubmissions', 'View submitted profiles'],
                ['scheduleInterviews', 'Request / schedule interviews'],
                ['downloadResumes', 'Download authorised resumes'],
                ['viewRates', 'View commercial billing rates'],
              ].map(([key, label]) => (
                <label className="adm-switch" key={key}>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedClient.portalAccess?.[key])}
                    onChange={() => togglePermission(selectedClient.id, key)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-title" style={{ marginBottom: 8 }}>
              Linked Requirements
            </div>
            {data.requirements
              .filter((r) => r.clientId === selectedClient.id)
              .map((req) => (
                <div
                  key={req.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '6px 0',
                    borderBottom: '1px solid var(--border-default)',
                    fontSize: 13,
                  }}
                >
                  <span>
                    <strong>{req.title}</strong> ({req.vacancies} open)
                  </span>
                  <Badge tone={statusTone(req.status)}>{req.status}</Badge>
                </div>
              ))}
          </div>

          <div className="adm-card">
            <div className="adm-card-title" style={{ marginBottom: 8 }}>
              Hiring History
            </div>
            {selectedClient.hiringHistory.length === 0 ? (
              <div className="adm-cell-sub">No past hires recorded yet.</div>
            ) : (
              selectedClient.hiringHistory.map((h, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 13,
                    padding: '5px 0',
                  }}
                >
                  <span>{h.role} — {h.count} hired</span>
                  <span className="adm-cell-sub">Last: {formatDate(h.lastHired)}</span>
                </div>
              ))
            )}
          </div>
        </Drawer>
      )}
    </>
  )
}
