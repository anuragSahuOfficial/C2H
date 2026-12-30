import { useState } from 'react'
import { Badge, PageHeader } from '../../../admin/components/AdminUI'
import { useAdminData } from '../../../admin/context/AdminDataContext'
import { formatDate } from '../../../admin/utils/formatters'
import { useOrgAuth } from '../../context/OrgAuthContext'

export function OrgProfileModule() {
  const { user } = useOrgAuth()
  const { data, updateCollection } = useAdminData()
  const orgClient = data.clients.find((c) => c.id === user?.clientId)
  const [newContact, setNewContact] = useState({ name: '', email: '', phone: '', title: '' })

  if (!orgClient) {
    return (
      <>
        <PageHeader title="Organisation Profile & Access" />
        <div className="adm-card">
          <div className="adm-empty">Organisation profile not found in local store.</div>
        </div>
      </>
    )
  }

  const accessItems = [
    { key: 'viewSubmissions', label: 'View Recommended Candidates' },
    { key: 'scheduleInterviews', label: 'Schedule Client Interviews' },
    { key: 'downloadResumes', label: 'Download Candidate Resumes' },
    { key: 'viewRates', label: 'View Candidate Rate Cards' },
  ]

  const addContact = (e) => {
    e.preventDefault()
    if (!newContact.name.trim() || !newContact.email.trim()) return
    updateCollection(
      'clients',
      (list) =>
        list.map((c) =>
          c.id === orgClient.id
            ? { ...c, contacts: [...(c.contacts || []), { ...newContact }] }
            : c,
        ),
      'Organisation Contact Added',
      `${orgClient.name} added contact ${newContact.name}.`,
      'Hiring contact added.',
    )
    setNewContact({ name: '', email: '', phone: '', title: '' })
  }

  return (
    <>
      <PageHeader
        title="Organisation Profile & Access"
        subtitle="View your account terms, manage hiring contacts, and inspect portal permissions set by TalentBridge Admin."
      />

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <div className="adm-card-title">{orgClient.name}</div>
            <Badge tone={orgClient.verified ? 'success' : 'warning'}>
              {orgClient.verified ? 'Verified' : 'Pending Verification'}
            </Badge>
          </div>
          <div className="adm-form-grid">
            <div>
              <div className="adm-cell-sub">Industry</div>
              <div className="adm-cell-primary">{orgClient.industry}</div>
            </div>
            <div>
              <div className="adm-cell-sub">City</div>
              <div className="adm-cell-primary">{orgClient.city}</div>
            </div>
            <div>
              <div className="adm-cell-sub">Account Manager</div>
              <div className="adm-cell-primary">{orgClient.accountManager}</div>
            </div>
            <div>
              <div className="adm-cell-sub">Billing Cycle</div>
              <div className="adm-cell-primary">{orgClient.billingCycle}</div>
            </div>
            <div>
              <div className="adm-cell-sub">Agreement Status</div>
              <div className="adm-cell-primary">{orgClient.agreementStatus}</div>
            </div>
            <div>
              <div className="adm-cell-sub">GST Number</div>
              <div className="adm-cell-primary">{orgClient.gstNumber || '—'}</div>
            </div>
            <div>
              <div className="adm-cell-sub">Onboarded</div>
              <div className="adm-cell-primary">{formatDate(orgClient.createdAt)}</div>
            </div>
            <div>
              <div className="adm-cell-sub">Status</div>
              <Badge tone={orgClient.status === 'Active' ? 'success' : 'danger'}>
                {orgClient.status}
              </Badge>
            </div>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <div className="adm-card-title">Portal Access Permissions</div>
              <div className="adm-card-sub">Managed by TalentBridge Admin in Client Management</div>
            </div>
          </div>
          <div className="org-permission-grid">
            {accessItems.map((item) => {
              const enabled = Boolean(orgClient.portalAccess?.[item.key])
              return (
                <div className="org-permission-card" key={item.key}>
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>{item.label}</span>
                  <Badge tone={enabled ? 'success' : 'neutral'}>
                    {enabled ? 'Enabled' : 'Restricted'}
                  </Badge>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-card-head">
          <div>
            <div className="adm-card-title">Hiring Contacts</div>
            <div className="adm-card-sub">People authorised to coordinate interviews and offers</div>
          </div>
        </div>
        <div className="adm-table-wrap" style={{ marginBottom: 16 }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Title</th>
                <th>Email</th>
                <th>Phone</th>
              </tr>
            </thead>
            <tbody>
              {(orgClient.contacts || []).map((ct, idx) => (
                <tr key={`${ct.email}-${idx}`}>
                  <td className="adm-cell-primary">{ct.name}</td>
                  <td>{ct.title}</td>
                  <td>{ct.email}</td>
                  <td>{ct.phone || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form className="adm-form-grid" onSubmit={addContact}>
          <div className="adm-form-field">
            <label className="adm-form-label">Name *</label>
            <input
              className="adm-input"
              required
              value={newContact.name}
              onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
            />
          </div>
          <div className="adm-form-field">
            <label className="adm-form-label">Title</label>
            <input
              className="adm-input"
              placeholder="Engineering Manager"
              value={newContact.title}
              onChange={(e) => setNewContact({ ...newContact, title: e.target.value })}
            />
          </div>
          <div className="adm-form-field">
            <label className="adm-form-label">Email *</label>
            <input
              type="email"
              className="adm-input"
              required
              value={newContact.email}
              onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
            />
          </div>
          <div className="adm-form-field">
            <label className="adm-form-label">Phone</label>
            <input
              className="adm-input"
              value={newContact.phone}
              onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
            />
          </div>
          <div className="adm-form-field full" style={{ alignItems: 'flex-start' }}>
            <button type="submit" className="adm-btn org-btn-primary">
              + Add Hiring Contact
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
