import { useState } from 'react'
import { Badge, Modal, PageHeader, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { daysUntil, formatDate, formatINR, generateId } from '../../utils/formatters'

export function PlacementsModule() {
  const { data, updateCollection } = useAdminData()
  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState(() => ({
    candidateId: data.candidates[0]?.id || '',
    clientId: data.clients[0]?.id || '',
    requirementId: data.requirements[0]?.id || '',
    commercialModel: 'C2H',
    offeredRate: 160000,
    billingRate: 255000,
    startDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
    guaranteeDays: 60,
  }))

  const handleAdd = (e) => {
    e.preventDefault()
    const gDays = Number(form.guaranteeDays) || 60
    const gEnd = new Date(new Date(form.startDate).getTime() + gDays * 86400000)
      .toISOString()
      .split('T')[0]

    const created = {
      id: generateId('PLC'),
      ...form,
      offeredRate: Number(form.offeredRate) || 0,
      billingRate: Number(form.billingRate) || 0,
      guaranteeDays: gDays,
      guaranteeEndDate: gEnd,
      joiningConfirmed: false,
      clientConfirmed: false,
      onboardingStatus: 'Documents Pending',
      placementStatus: 'Offer Extended',
      replacementStatus: 'None',
    }
    updateCollection(
      'placements',
      (list) => [created, ...list],
      'Placement Created',
      `Created placement offer ${created.id} for candidate ${created.candidateId}.`,
      'Placement record created.',
    )
    setAddOpen(false)
  }

  const updatePlacement = (id, patch, action, details) => {
    updateCollection(
      'placements',
      (list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      action,
      details,
      'Placement updated.',
    )
  }

  return (
    <>
      <PageHeader
        title="Placement Management"
        subtitle="Track selected candidates, offers, joining & client confirmation, onboarding, and replacement guarantees."
        actions={
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => setAddOpen(true)}>
            + Add Placement
          </button>
        }
      />

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Placement / Candidate</th>
                <th>Client & Model</th>
                <th>Offer / Billing</th>
                <th>Start & Confirmations</th>
                <th>Onboarding & Status</th>
                <th>Guarantee & Replacement</th>
              </tr>
            </thead>
            <tbody>
              {data.placements.map((plc) => {
                const cand = data.candidates.find((c) => c.id === plc.candidateId)
                const client = data.clients.find((c) => c.id === plc.clientId)
                const gLeft = daysUntil(plc.guaranteeEndDate)
                return (
                  <tr key={plc.id}>
                    <td>
                      <div className="adm-cell-primary">{cand?.fullName || plc.candidateId}</div>
                      <div className="adm-cell-sub">{plc.id} · {plc.requirementId}</div>
                    </td>
                    <td>
                      <div>{client?.name || plc.clientId}</div>
                      <Badge tone="purple">{plc.commercialModel}</Badge>
                    </td>
                    <td>
                      <div>Offer: {formatINR(plc.offeredRate)}/mo</div>
                      <div className="adm-cell-sub">
                        {plc.billingRate > 0 ? `Bill: ${formatINR(plc.billingRate)}/mo` : 'Direct hire fee'}
                      </div>
                    </td>
                    <td>
                      <div>Start: {formatDate(plc.startDate)}</div>
                      <div className="adm-actions-row" style={{ marginTop: 6 }}>
                        <label className="adm-switch" style={{ fontSize: 11.5 }}>
                          <input
                            type="checkbox"
                            checked={plc.joiningConfirmed}
                            onChange={() =>
                              updatePlacement(
                                plc.id,
                                { joiningConfirmed: !plc.joiningConfirmed },
                                'Joining Confirmation Updated',
                                `Toggled joining confirmation on ${plc.id}.`,
                              )
                            }
                          />
                          <span>Joined</span>
                        </label>
                        <label className="adm-switch" style={{ fontSize: 11.5 }}>
                          <input
                            type="checkbox"
                            checked={plc.clientConfirmed}
                            onChange={() =>
                              updatePlacement(
                                plc.id,
                                { clientConfirmed: !plc.clientConfirmed },
                                'Client Confirmation Updated',
                                `Toggled client confirmation on ${plc.id}.`,
                              )
                            }
                          />
                          <span>Client OK</span>
                        </label>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <select
                          className="adm-select"
                          style={{ padding: '4px 6px', fontSize: 12 }}
                          value={plc.onboardingStatus}
                          onChange={(e) =>
                            updatePlacement(
                              plc.id,
                              { onboardingStatus: e.target.value },
                              'Onboarding Updated',
                              `${plc.id} onboarding → ${e.target.value}`,
                            )
                          }
                        >
                          <option value="Documents Pending">Documents Pending</option>
                          <option value="BGV In Progress">BGV In Progress</option>
                          <option value="IT Access Pending">IT Access Pending</option>
                          <option value="Active">Active</option>
                        </select>
                        <select
                          className="adm-select"
                          style={{ padding: '4px 6px', fontSize: 12 }}
                          value={plc.placementStatus}
                          onChange={(e) =>
                            updatePlacement(
                              plc.id,
                              { placementStatus: e.target.value },
                              'Placement Status Updated',
                              `${plc.id} status → ${e.target.value}`,
                            )
                          }
                        >
                          <option value="Offer Extended">Offer Extended</option>
                          <option value="Offer Accepted">Offer Accepted</option>
                          <option value="Active">Active</option>
                          <option value="Completed">Completed</option>
                          <option value="Dropped">Dropped</option>
                        </select>
                      </div>
                    </td>
                    <td>
                      <div>
                        <Badge tone={gLeft !== null && gLeft > 0 ? 'info' : 'neutral'}>
                          {plc.guaranteeDays}d · {gLeft !== null && gLeft > 0 ? `${gLeft}d left` : 'Ended'}
                        </Badge>
                      </div>
                      <div className="adm-cell-sub" style={{ marginTop: 4 }}>
                        Replacement:{' '}
                        <Badge tone={statusTone(plc.replacementStatus === 'None' ? 'Active' : 'Pending')}>
                          {plc.replacementStatus}
                        </Badge>
                      </div>
                      {plc.replacementStatus === 'None' && (
                        <button
                          type="button"
                          className="adm-btn-link"
                          style={{ marginTop: 4, fontSize: 11.5 }}
                          onClick={() =>
                            updatePlacement(
                              plc.id,
                              { replacementStatus: 'Requested' },
                              'Replacement Requested',
                              `Initiated replacement guarantee claim on ${plc.id}.`,
                            )
                          }
                        >
                          Claim replacement
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {addOpen && (
        <Modal
          title="Add Selected Candidate Placement"
          onClose={() => setAddOpen(false)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setAddOpen(false)}>Cancel</button>
              <button type="submit" form="plc-form" className="adm-btn adm-btn-primary">Create Placement</button>
            </>
          }
        >
          <form id="plc-form" className="adm-form-grid" onSubmit={handleAdd}>
            <div className="adm-form-field">
              <label className="adm-form-label">Candidate</label>
              <select className="adm-select" value={form.candidateId} onChange={(e) => setForm({ ...form, candidateId: e.target.value })}>
                {data.candidates.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Client</label>
              <select className="adm-select" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
                {data.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Requirement</label>
              <select className="adm-select" value={form.requirementId} onChange={(e) => setForm({ ...form, requirementId: e.target.value })}>
                {data.requirements.map((r) => <option key={r.id} value={r.id}>{r.id} — {r.title}</option>)}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Commercial Model</label>
              <select className="adm-select" value={form.commercialModel} onChange={(e) => setForm({ ...form, commercialModel: e.target.value })}>
                <option value="C2H">C2H</option>
                <option value="Managed Staffing">Managed Staffing</option>
                <option value="Direct Hire">Direct Hire</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Offered Compensation (₹/mo)</label>
              <input type="number" className="adm-input" value={form.offeredRate} onChange={(e) => setForm({ ...form, offeredRate: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Client Billing Rate (₹/mo)</label>
              <input type="number" className="adm-input" value={form.billingRate} onChange={(e) => setForm({ ...form, billingRate: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Start Date</label>
              <input type="date" className="adm-input" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Guarantee Period (days)</label>
              <input type="number" className="adm-input" value={form.guaranteeDays} onChange={(e) => setForm({ ...form, guaranteeDays: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
