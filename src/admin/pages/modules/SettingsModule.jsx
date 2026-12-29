import { useState } from 'react'
import { isS3Configured } from '../../../user/services/s3UploadService'
import { Badge, PageHeader, Tabs, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { formatDateTime, generateId } from '../../utils/formatters'

const PERM_KEYS = [
  'clients',
  'requirements',
  'candidates',
  'screening',
  'submissions',
  'interviews',
  'placements',
  'contracts',
  'finance',
  'vendors',
  'settings',
]

export function SettingsModule() {
  const { data, updateCollection, resetDemoData } = useAdminData()
  const [tab, setTab] = useState('users')
  const [newSkill, setNewSkill] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'Senior Recruiter', department: 'Talent Acquisition' })

  const addUser = (e) => {
    e.preventDefault()
    if (!newUser.name.trim() || !newUser.email.trim()) return
    updateCollection(
      'users',
      (list) => [
        ...list,
        { id: generateId('USR'), ...newUser, status: 'Active', lastLogin: new Date().toISOString() },
      ],
      'User Added',
      `Added internal user ${newUser.name} (${newUser.role}).`,
      'User created.',
    )
    setNewUser({ name: '', email: '', role: 'Senior Recruiter', department: 'Talent Acquisition' })
  }

  const toggleUserStatus = (usr) => {
    updateCollection(
      'users',
      (list) =>
        list.map((u) =>
          u.id === usr.id ? { ...u, status: u.status === 'Active' ? 'Inactive' : 'Active' } : u,
        ),
      'User Status Updated',
      `Toggled ${usr.name} status.`,
      'User status updated.',
    )
  }

  const toggleRolePerm = (roleName, perm) => {
    updateCollection(
      'roles',
      (list) =>
        list.map((r) =>
          r.name === roleName
            ? { ...r, permissions: { ...r.permissions, [perm]: !r.permissions[perm] } }
            : r,
        ),
      'Permission Updated',
      `Toggled '${perm}' permission for role ${roleName}.`,
      'Role permission saved.',
    )
  }

  const updateSettings = (patch, label) => {
    updateCollection(
      'settings',
      (prev) => ({ ...prev, ...patch }),
      'Settings Updated',
      label || 'Updated system configuration.',
      'Settings saved.',
    )
  }

  const updateNotificationSetting = (key, value) => {
    updateCollection(
      'settings',
      (prev) => ({ ...prev, notifications: { ...prev.notifications, [key]: value } }),
      'Notification Settings',
      `Updated notification setting ${key}.`,
      'Notification preference saved.',
    )
  }

  return (
    <>
      <PageHeader
        title="Admin Settings"
        subtitle="Users, roles & permissions, masters, templates, commission/billing rules, notifications, audit logs, and system configuration."
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'users', label: 'Users' },
          { id: 'roles', label: 'Roles & Permissions' },
          { id: 'masters', label: 'Categories & Skills' },
          { id: 'templates', label: 'Email Templates' },
          { id: 'rules', label: 'Rules & Billing' },
          { id: 'audit', label: `Audit Logs (${data.auditLogs.length})` },
          { id: 'system', label: 'System Config' },
        ]}
      />

      {tab === 'users' && (
        <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <form className="adm-toolbar" onSubmit={addUser}>
            <input className="adm-input" placeholder="Full name" required value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
            <input type="email" className="adm-input" placeholder="Email" required value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
            <select className="adm-select" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
              {data.roles.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
            </select>
            <button type="submit" className="adm-btn adm-btn-primary">+ Add User</button>
          </form>

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="adm-cell-primary">{u.name}</div>
                      <div className="adm-cell-sub">{u.email}</div>
                    </td>
                    <td><Badge tone="info">{u.role}</Badge></td>
                    <td>{u.department}</td>
                    <td><Badge tone={statusTone(u.status)}>{u.status}</Badge></td>
                    <td>
                      <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => toggleUserStatus(u)}>
                        {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Role</th>
                  {PERM_KEYS.map((p) => (
                    <th key={p}>{p}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.roles.map((role) => (
                  <tr key={role.name}>
                    <td>
                      <div className="adm-cell-primary">{role.name}</div>
                      <div className="adm-cell-sub">{role.description}</div>
                    </td>
                    {PERM_KEYS.map((p) => (
                      <td key={p} style={{ textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(role.permissions[p])}
                          onChange={() => toggleRolePerm(role.name, p)}
                          aria-label={`${role.name} ${p} permission`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'masters' && (
        <div className="adm-grid-2">
          <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="adm-card-title">Job Categories ({data.jobCategories.length})</h2>
            <form
              className="adm-toolbar"
              onSubmit={(e) => {
                e.preventDefault()
                if (!newCategory.trim()) return
                updateCollection(
                  'jobCategories',
                  (list) => Array.from(new Set([...list, newCategory.trim()])),
                  'Category Added',
                  `Added job category: ${newCategory.trim()}`,
                  'Job category added.',
                )
                setNewCategory('')
              }}
            >
              <input className="adm-input" placeholder="New category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
              <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">Add</button>
            </form>
            <div className="adm-chip-row">
              {data.jobCategories.map((cat) => (
                <Badge key={cat} tone="purple">
                  {cat}{' '}
                  <button
                    type="button"
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'inherit', padding: 0 }}
                    onClick={() =>
                      updateCollection('jobCategories', (list) => list.filter((x) => x !== cat))
                    }
                  >
                    ×
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="adm-card-title">Skills Master ({data.skillsMaster.length})</h2>
            <form
              className="adm-toolbar"
              onSubmit={(e) => {
                e.preventDefault()
                if (!newSkill.trim()) return
                updateCollection(
                  'skillsMaster',
                  (list) => Array.from(new Set([...list, newSkill.trim()])),
                  'Skill Added',
                  `Added skill: ${newSkill.trim()}`,
                  'Skill added.',
                )
                setNewSkill('')
              }}
            >
              <input className="adm-input" placeholder="New skill" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} />
              <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">Add</button>
            </form>
            <div className="adm-chip-row">
              {data.skillsMaster.map((skill) => (
                <Badge key={skill} tone="info">
                  {skill}{' '}
                  <button
                    type="button"
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'inherit', padding: 0 }}
                    onClick={() =>
                      updateCollection('skillsMaster', (list) => list.filter((x) => x !== skill))
                    }
                  >
                    ×
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'templates' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {data.emailTemplates.map((tpl) => (
            <div className="adm-card" key={tpl.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="adm-card-title">{tpl.name}</div>
              <input
                className="adm-input"
                value={tpl.subject}
                onChange={(e) =>
                  updateCollection('emailTemplates', (list) =>
                    list.map((t) => (t.id === tpl.id ? { ...t, subject: e.target.value } : t)),
                  )
                }
              />
              <textarea
                className="adm-textarea"
                style={{ minHeight: 95 }}
                value={tpl.body}
                onChange={(e) =>
                  updateCollection('emailTemplates', (list) =>
                    list.map((t) => (t.id === tpl.id ? { ...t, body: e.target.value } : t)),
                  )
                }
              />
            </div>
          ))}
        </div>
      )}

      {tab === 'rules' && (
        <div className="adm-grid-2">
          <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="adm-card-title">Commission & Billing Rules</h2>
            <div className="adm-form-field">
              <label className="adm-form-label">Default Placement Commission (%)</label>
              <input
                type="number"
                className="adm-input"
                value={data.settings.defaultCommissionPercent}
                onChange={(e) => updateSettings({ defaultCommissionPercent: Number(e.target.value) })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Managed Staffing Margin Target (%)</label>
              <input
                type="number"
                className="adm-input"
                value={data.settings.managedStaffingMarginTarget}
                onChange={(e) => updateSettings({ managedStaffingMarginTarget: Number(e.target.value) })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Default Vendor Commission (%)</label>
              <input
                type="number"
                className="adm-input"
                value={data.settings.vendorDefaultCommission}
                onChange={(e) => updateSettings({ vendorDefaultCommission: Number(e.target.value) })}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">GST Rate (%)</label>
              <input
                type="number"
                className="adm-input"
                value={data.settings.gstPercent}
                onChange={(e) => updateSettings({ gstPercent: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="adm-card-title">Notification & Governance Settings</h2>
            <label className="adm-switch">
              <input
                type="checkbox"
                checked={data.settings.requireScreeningApproval}
                onChange={(e) => updateSettings({ requireScreeningApproval: e.target.checked })}
              />
              <span>Require screening approval before client submission</span>
            </label>
            <label className="adm-switch">
              <input
                type="checkbox"
                checked={data.settings.preventDuplicateSubmissions}
                onChange={(e) => updateSettings({ preventDuplicateSubmissions: e.target.checked })}
              />
              <span>Block duplicate submissions by default</span>
            </label>
            <label className="adm-switch">
              <input
                type="checkbox"
                checked={data.settings.notifications.newCandidateUpload}
                onChange={(e) => updateNotificationSetting('newCandidateUpload', e.target.checked)}
              />
              <span>Notify on new candidate resume uploads</span>
            </label>
            <label className="adm-switch">
              <input
                type="checkbox"
                checked={data.settings.notifications.overdueInvoiceAlerts}
                onChange={(e) => updateNotificationSetting('overdueInvoiceAlerts', e.target.checked)}
              />
              <span>Overdue invoice alerts</span>
            </label>
            <div className="adm-form-field">
              <label className="adm-form-label">Contract Expiry Alert Window (days)</label>
              <input
                type="number"
                className="adm-input"
                value={data.settings.notifications.contractExpiryAlertDays}
                onChange={(e) =>
                  updateNotificationSetting('contractExpiryAlertDays', Number(e.target.value))
                }
              />
            </div>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{formatDateTime(log.timestamp)}</td>
                    <td className="adm-cell-primary">{log.actor}</td>
                    <td><Badge tone={statusTone(log.action)}>{log.action}</Badge></td>
                    <td>{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'system' && (
        <div className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 640 }}>
          <h2 className="adm-card-title">System Configuration</h2>
          <div className="adm-form-field">
            <label className="adm-form-label">Portal Name</label>
            <input
              className="adm-input"
              value={data.settings.portalName}
              onChange={(e) => updateSettings({ portalName: e.target.value })}
            />
          </div>
          <div className="adm-form-field">
            <label className="adm-form-label">Operations Support Email</label>
            <input
              className="adm-input"
              value={data.settings.supportEmail}
              onChange={(e) => updateSettings({ supportEmail: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="adm-form-label">Amazon S3 (Cognito):</span>
            <Badge tone={isS3Configured ? 'success' : 'warning'}>
              {isS3Configured ? 'Configured & Live' : 'Preview Mode (configure .env)'}
            </Badge>
          </div>
          <div style={{ borderTop: '1px solid var(--border-default)', paddingTop: 14 }}>
            <button type="button" className="adm-btn adm-btn-danger" onClick={resetDemoData}>
              Reset All Demo Data to Defaults
            </button>
          </div>
        </div>
      )}
    </>
  )
}
