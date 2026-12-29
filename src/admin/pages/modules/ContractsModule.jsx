import { useState } from 'react'
import { Badge, Modal, PageHeader, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { daysUntil, formatDate, formatINR, generateId } from '../../utils/formatters'

export function ContractsModule() {
  const { data, updateCollection } = useAdminData()
  const [addOpen, setAddOpen] = useState(false)
  const [modal, setModal] = useState(null) // { contract, mode: 'renew'|'rate' }
  const [renewDate, setRenewDate] = useState('')
  const [newRate, setNewRate] = useState('')
  const [rateNote, setRateNote] = useState('')

  const alertDays = data.settings.notifications?.contractExpiryAlertDays || 30

  const [form, setForm] = useState(() => ({
    candidateId: data.candidates[0]?.id || '',
    clientId: data.clients[0]?.id || '',
    requirementId: data.requirements[0]?.id || '',
    contractType: 'C2H',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0],
    documentName: 'sow-contract-2026.pdf',
    billingTerms: 'Net 30 · Monthly Timesheet',
    candidateCompensation: 150000,
    clientBillingRate: 245000,
  }))

  const handleAdd = (e) => {
    e.preventDefault()
    const created = {
      id: generateId('CON'),
      ...form,
      candidateCompensation: Number(form.candidateCompensation) || 0,
      clientBillingRate: Number(form.clientBillingRate) || 0,
      status: 'Active',
      rateHistory: [],
    }
    updateCollection(
      'contracts',
      (list) => [created, ...list],
      'Contract Added',
      `Created ${created.contractType} contract ${created.id}.`,
      'Contract created.',
    )
    setAddOpen(false)
  }

  const handleRenewOrRate = (e) => {
    e.preventDefault()
    if (!modal) return
    const { contract, mode } = modal
    if (mode === 'renew') {
      updateCollection(
        'contracts',
        (list) =>
          list.map((c) =>
            c.id === contract.id ? { ...c, endDate: renewDate, status: 'Active' } : c,
          ),
        'Contract Renewed',
        `Renewed contract ${contract.id} through ${formatDate(renewDate)}.`,
        'Contract renewed successfully.',
      )
    } else {
      const nextRate = Number(newRate) || contract.clientBillingRate
      updateCollection(
        'contracts',
        (list) =>
          list.map((c) =>
            c.id === contract.id
              ? {
                  ...c,
                  clientBillingRate: nextRate,
                  rateHistory: [
                    {
                      date: new Date().toISOString().split('T')[0],
                      oldRate: c.clientBillingRate,
                      newRate: nextRate,
                      note: rateNote || 'Commercial revision',
                    },
                    ...(c.rateHistory || []),
                  ],
                }
              : c,
          ),
        'Contract Rate Changed',
        `Updated billing rate on ${contract.id}: ${formatINR(contract.clientBillingRate)} → ${formatINR(nextRate)}.`,
        'Billing rate updated.',
      )
    }
    setModal(null)
  }

  const markCompleted = (contract) => {
    updateCollection(
      'contracts',
      (list) =>
        list.map((c) => (c.id === contract.id ? { ...c, status: 'Completed' } : c)),
      'Contract Completed',
      `Marked contract ${contract.id} as Completed.`,
      'Contract marked completed.',
    )
  }

  return (
    <>
      <PageHeader
        title="Contract Management"
        subtitle="Manage contract terms, documents, billing rates, margins, renewals, rate changes, and expiry alerts."
        actions={
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => setAddOpen(true)}>
            + Add Contract
          </button>
        }
      />

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Contract / Candidate</th>
                <th>Client & Document</th>
                <th>Duration & Alert</th>
                <th>Comp / Bill / Margin</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.contracts.map((con) => {
                const cand = data.candidates.find((c) => c.id === con.candidateId)
                const client = data.clients.find((c) => c.id === con.clientId)
                const margin = (Number(con.clientBillingRate) || 0) - (Number(con.candidateCompensation) || 0)
                const marginPct =
                  con.clientBillingRate > 0 ? Math.round((margin / con.clientBillingRate) * 100) : 0
                const left = daysUntil(con.endDate)
                const expiringSoon = con.status === 'Active' && left !== null && left >= 0 && left <= alertDays

                return (
                  <tr key={con.id}>
                    <td>
                      <div className="adm-cell-primary">{cand?.fullName || con.candidateId}</div>
                      <div className="adm-cell-sub">{con.id} · {con.contractType}</div>
                    </td>
                    <td>
                      <div>{client?.name || con.clientId}</div>
                      <div className="adm-cell-sub">{con.documentName} · {con.billingTerms}</div>
                    </td>
                    <td>
                      <div>{formatDate(con.startDate)} → {formatDate(con.endDate)}</div>
                      {expiringSoon && (
                        <Badge tone="danger">Expiring in {left} days</Badge>
                      )}
                    </td>
                    <td>
                      <div>Bill: <strong>{formatINR(con.clientBillingRate)}</strong> · Comp: {formatINR(con.candidateCompensation)}</div>
                      <div className="adm-cell-sub">
                        Margin: {formatINR(margin)}/mo ({marginPct}%)
                        {con.rateHistory?.length > 0 && ` · ${con.rateHistory.length} rate change(s)`}
                      </div>
                    </td>
                    <td>
                      <Badge tone={statusTone(con.status)}>{con.status}</Badge>
                    </td>
                    <td>
                      <div className="adm-actions-row">
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary adm-btn-sm"
                          onClick={() => {
                            const suggested = new Date(new Date(con.endDate).getTime() + 180 * 86400000)
                              .toISOString()
                              .split('T')[0]
                            setRenewDate(suggested)
                            setModal({ contract: con, mode: 'renew' })
                          }}
                        >
                          Renew
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-ghost adm-btn-sm"
                          onClick={() => {
                            setNewRate(con.clientBillingRate)
                            setRateNote('')
                            setModal({ contract: con, mode: 'rate' })
                          }}
                        >
                          Rate Change
                        </button>
                        {con.status === 'Active' && (
                          <button
                            type="button"
                            className="adm-btn adm-btn-ghost adm-btn-sm"
                            onClick={() => markCompleted(con)}
                          >
                            Complete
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

      {addOpen && (
        <Modal
          title="Add New Contract"
          onClose={() => setAddOpen(false)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setAddOpen(false)}>Cancel</button>
              <button type="submit" form="con-form" className="adm-btn adm-btn-primary">Create Contract</button>
            </>
          }
        >
          <form id="con-form" className="adm-form-grid" onSubmit={handleAdd}>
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
              <label className="adm-form-label">Contract Type</label>
              <select className="adm-select" value={form.contractType} onChange={(e) => setForm({ ...form, contractType: e.target.value })}>
                <option value="C2H">C2H</option>
                <option value="Managed Staffing">Managed Staffing</option>
                <option value="T&M Contract">T&M Contract</option>
                <option value="Fixed Term">Fixed Term</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Document Reference</label>
              <input className="adm-input" value={form.documentName} onChange={(e) => setForm({ ...form, documentName: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Start Date</label>
              <input type="date" className="adm-input" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">End Date</label>
              <input type="date" className="adm-input" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Candidate Comp (₹/mo)</label>
              <input type="number" className="adm-input" value={form.candidateCompensation} onChange={(e) => setForm({ ...form, candidateCompensation: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Client Billing Rate (₹/mo)</label>
              <input type="number" className="adm-input" value={form.clientBillingRate} onChange={(e) => setForm({ ...form, clientBillingRate: e.target.value })} />
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Billing Terms</label>
              <input className="adm-input" value={form.billingTerms} onChange={(e) => setForm({ ...form, billingTerms: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}

      {modal && (
        <Modal
          title={modal.mode === 'renew' ? `Renew Contract (${modal.contract.id})` : `Update Billing Rate (${modal.contract.id})`}
          onClose={() => setModal(null)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" form="con-action-form" className="adm-btn adm-btn-primary">Save</button>
            </>
          }
        >
          <form id="con-action-form" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={handleRenewOrRate}>
            {modal.mode === 'renew' ? (
              <div className="adm-form-field">
                <label className="adm-form-label">New Contract End Date</label>
                <input type="date" className="adm-input" required value={renewDate} onChange={(e) => setRenewDate(e.target.value)} />
              </div>
            ) : (
              <>
                <div className="adm-form-field">
                  <label className="adm-form-label">New Client Billing Rate (₹/mo)</label>
                  <input type="number" className="adm-input" required value={newRate} onChange={(e) => setNewRate(e.target.value)} />
                </div>
                <div className="adm-form-field">
                  <label className="adm-form-label">Adjustment Note</label>
                  <input className="adm-input" placeholder="e.g., Renewal uplift / scope change" value={rateNote} onChange={(e) => setRateNote(e.target.value)} />
                </div>
              </>
            )}
          </form>
        </Modal>
      )}
    </>
  )
}
