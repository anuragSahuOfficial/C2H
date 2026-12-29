import { useState } from 'react'
import { Badge, Modal, PageHeader } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { formatDate, formatINR, generateId } from '../../utils/formatters'
import { findDuplicateCandidates } from '../../utils/matchingEngine'

export function VendorsModule() {
  const { data, updateCollection } = useAdminData()
  const [addOpen, setAddOpen] = useState(false)
  const [payoutVendor, setPayoutVendor] = useState(null)
  const [payoutForm, setPayoutForm] = useState({ amount: 0, reference: '', note: '' })
  const [form, setForm] = useState({
    name: '',
    contactName: '',
    email: '',
    phone: '',
    city: 'Bengaluru',
    commissionPercent: data.settings.vendorDefaultCommission || 8,
  })

  const duplicateInfo = findDuplicateCandidates(data.candidates)

  const handleRegister = (e) => {
    e.preventDefault()
    const created = {
      id: generateId('VND'),
      ...form,
      commissionPercent: Number(form.commissionPercent) || 8,
      verified: false,
      agreementStatus: 'Verification Pending',
      payableAmount: 0,
      payoutHistory: [],
      createdAt: new Date().toISOString().split('T')[0],
    }
    updateCollection(
      'vendors',
      (list) => [created, ...list],
      'Vendor Registered',
      `Registered recruitment partner ${created.name}.`,
      'Vendor registered.',
    )
    setAddOpen(false)
  }

  const toggleVerify = (vendor) => {
    updateCollection(
      'vendors',
      (list) =>
        list.map((v) =>
          v.id === vendor.id
            ? {
                ...v,
                verified: !v.verified,
                agreementStatus: !v.verified ? 'Active SLA (Signed)' : 'Verification Pending',
              }
            : v,
        ),
      'Vendor Verification',
      `${vendor.verified ? 'Unverified' : 'Verified'} vendor ${vendor.name}.`,
      'Vendor verification updated.',
    )
  }

  const recordPayout = (e) => {
    e.preventDefault()
    if (!payoutVendor) return
    const amt = Number(payoutForm.amount) || 0
    updateCollection(
      'vendors',
      (list) =>
        list.map((v) =>
          v.id === payoutVendor.id
            ? {
                ...v,
                payableAmount: Math.max(0, (v.payableAmount || 0) - amt),
                payoutHistory: [
                  {
                    id: generateId('PAY-V'),
                    date: new Date().toISOString().split('T')[0],
                    amount: amt,
                    reference: payoutForm.reference || `UTR-${Date.now().toString().slice(-8)}`,
                    note: payoutForm.note || 'Partner commission payout',
                  },
                  ...(v.payoutHistory || []),
                ],
              }
            : v,
        ),
      'Vendor Payout Recorded',
      `Recorded payout of ${formatINR(amt)} to ${payoutVendor.name}.`,
      'Vendor payout logged.',
    )
    setPayoutVendor(null)
  }

  return (
    <>
      <PageHeader
        title="Vendor & Recruitment Partner Management"
        subtitle="Manage partner verification, agreements, source attribution, duplicate checks, commissions, and payout history."
        actions={
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => setAddOpen(true)}>
            + Register Vendor
          </button>
        }
      />

      <div className="adm-card adm-card-flush">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Vendor / Contact</th>
                <th>Agreement & Status</th>
                <th>Source Attribution & Performance</th>
                <th>Duplicates</th>
                <th>Commission & Payable</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.vendors.map((v) => {
                const sourced = data.candidates.filter((c) => c.vendorId === v.id)
                const placed = sourced.filter((c) => c.status === 'Placed' || c.status === 'Selected').length
                const dupCount = sourced.filter((c) => duplicateInfo.duplicateIds.has(c.id)).length
                const paidTotal = (v.payoutHistory || []).reduce((s, p) => s + (Number(p.amount) || 0), 0)

                return (
                  <tr key={v.id}>
                    <td>
                      <div className="adm-cell-primary">{v.name}</div>
                      <div className="adm-cell-sub">{v.contactName} · {v.email} · {v.city}</div>
                    </td>
                    <td>
                      <Badge tone={v.verified ? 'success' : 'warning'}>
                        {v.verified ? 'Verified' : 'Pending'}
                      </Badge>
                      <div className="adm-cell-sub">{v.agreementStatus}</div>
                    </td>
                    <td>
                      <div>{sourced.length} sourced · {placed} placed/selected</div>
                      <div className="adm-cell-sub">
                        Conv: {sourced.length ? Math.round((placed / sourced.length) * 100) : 0}%
                      </div>
                    </td>
                    <td>
                      <Badge tone={dupCount > 0 ? 'danger' : 'success'}>
                        {dupCount} flagged
                      </Badge>
                    </td>
                    <td>
                      <div>{v.commissionPercent}% · Payable: <strong>{formatINR(v.payableAmount)}</strong></div>
                      <div className="adm-cell-sub">Paid: {formatINR(paidTotal)}</div>
                    </td>
                    <td>
                      <div className="adm-actions-row">
                        <button
                          type="button"
                          className="adm-btn adm-btn-secondary adm-btn-sm"
                          onClick={() => toggleVerify(v)}
                        >
                          {v.verified ? 'Unverify' : 'Verify'}
                        </button>
                        {v.payableAmount > 0 && (
                          <button
                            type="button"
                            className="adm-btn adm-btn-success adm-btn-sm"
                            onClick={() => {
                              setPayoutVendor(v)
                              setPayoutForm({ amount: v.payableAmount, reference: '', note: '' })
                            }}
                          >
                            Record Payout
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

      <div className="adm-card">
        <div className="adm-card-title" style={{ marginBottom: 10 }}>Vendor Payout History</div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Reference</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {data.vendors.flatMap((v) =>
                (v.payoutHistory || []).map((p) => (
                  <tr key={p.id}>
                    <td className="adm-cell-primary">{v.name}</td>
                    <td>{formatDate(p.date)}</td>
                    <td>{formatINR(p.amount)}</td>
                    <td><code>{p.reference}</code></td>
                    <td>{p.note}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </div>

      {addOpen && (
        <Modal
          title="Register Recruitment Vendor"
          onClose={() => setAddOpen(false)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setAddOpen(false)}>Cancel</button>
              <button type="submit" form="vnd-form" className="adm-btn adm-btn-primary">Register</button>
            </>
          }
        >
          <form id="vnd-form" className="adm-form-grid" onSubmit={handleRegister}>
            <div className="adm-form-field">
              <label className="adm-form-label">Vendor Name *</label>
              <input className="adm-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Contact Person</label>
              <input className="adm-input" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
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
              <label className="adm-form-label">City</label>
              <input className="adm-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Commission (%)</label>
              <input type="number" className="adm-input" value={form.commissionPercent} onChange={(e) => setForm({ ...form, commissionPercent: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}

      {payoutVendor && (
        <Modal
          title={`Record Payout — ${payoutVendor.name}`}
          onClose={() => setPayoutVendor(null)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setPayoutVendor(null)}>Cancel</button>
              <button type="submit" form="pay-vnd-form" className="adm-btn adm-btn-primary">Save Payout</button>
            </>
          }
        >
          <form id="pay-vnd-form" className="adm-form-grid" onSubmit={recordPayout}>
            <div className="adm-form-field">
              <label className="adm-form-label">Amount (₹)</label>
              <input type="number" className="adm-input" required value={payoutForm.amount} onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">UTR / Reference</label>
              <input className="adm-input" value={payoutForm.reference} onChange={(e) => setPayoutForm({ ...payoutForm, reference: e.target.value })} />
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Note</label>
              <input className="adm-input" value={payoutForm.note} onChange={(e) => setPayoutForm({ ...payoutForm, note: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
