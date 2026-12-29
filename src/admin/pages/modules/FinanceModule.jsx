import { useState } from 'react'
import { Badge, Modal, PageHeader, StatCard, Tabs, statusTone } from '../../components/AdminUI'
import { useAdminData } from '../../context/AdminDataContext'
import { exportToCSV, formatDate, formatINR, formatINRCompact, generateId } from '../../utils/formatters'

export function FinanceModule() {
  const { data, updateCollection, notify } = useAdminData()
  const [tab, setTab] = useState('invoices')
  const [invOpen, setInvOpen] = useState(false)
  const [form, setForm] = useState(() => ({
    clientId: data.clients[0]?.id || '',
    category: 'Managed Staffing',
    amount: 250000,
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    description: '',
  }))

  const totalBilling = data.invoices.reduce((s, i) => s + (Number(i.amount) || 0), 0)
  const placementCommission = data.invoices
    .filter((i) => i.category === 'Placement Commission')
    .reduce((s, i) => s + (Number(i.amount) || 0), 0)
  const staffingBilling = data.invoices
    .filter((i) => i.category === 'Managed Staffing')
    .reduce((s, i) => s + (Number(i.amount) || 0), 0)
  const outstandingPayments = data.invoices
    .filter((i) => i.status !== 'Paid')
    .reduce((s, i) => s + (Number(i.amount) || 0), 0)
  const candidatePaymentsTotal = data.candidatePayments.reduce(
    (s, p) => s + (Number(p.amount) || 0),
    0,
  )
  const vendorCommissions = data.vendors.reduce(
    (s, v) =>
      s +
      (v.payableAmount || 0) +
      (v.payoutHistory || []).reduce((ps, p) => ps + (Number(p.amount) || 0), 0),
    0,
  )
  const grossMargin = totalBilling - candidatePaymentsTotal
  const netContribution = grossMargin - vendorCommissions

  const createInvoice = (e) => {
    e.preventDefault()
    const created = {
      id: generateId('INV'),
      ...form,
      amount: Number(form.amount) || 0,
      issueDate: new Date().toISOString().split('T')[0],
      status: 'Pending',
      reconciled: false,
    }
    updateCollection(
      'invoices',
      (list) => [created, ...list],
      'Invoice Created',
      `Created invoice ${created.id} for ${formatINR(created.amount)}.`,
      'Client invoice created.',
    )
    setInvOpen(false)
  }

  const markInvoicePaid = (inv) => {
    updateCollection(
      'invoices',
      (list) => list.map((i) => (i.id === inv.id ? { ...i, status: 'Paid' } : i)),
      'Invoice Paid',
      `Marked invoice ${inv.id} (${formatINR(inv.amount)}) as Paid.`,
      'Invoice marked paid.',
    )
  }

  const toggleReconcile = (inv) => {
    updateCollection(
      'invoices',
      (list) => list.map((i) => (i.id === inv.id ? { ...i, reconciled: !i.reconciled } : i)),
      'Payment Reconciliation',
      `${inv.reconciled ? 'Unreconciled' : 'Reconciled'} invoice ${inv.id}.`,
      'Reconciliation status updated.',
    )
  }

  const markCandidatePaid = (pay) => {
    updateCollection(
      'candidatePayments',
      (list) =>
        list.map((p) =>
          p.id === pay.id
            ? {
                ...p,
                status: 'Paid',
                paidDate: new Date().toISOString().split('T')[0],
                reference: `NEFT-${Date.now().toString().slice(-8)}`,
              }
            : p,
        ),
      'Candidate Payment Sent',
      `Marked candidate payout ${pay.id} (${formatINR(pay.amount)}) Paid.`,
      'Candidate payout recorded.',
    )
  }

  const exportFinancialReport = () => {
    const rows = data.invoices.map((i) => {
      const client = data.clients.find((c) => c.id === i.clientId)
      return {
        InvoiceID: i.id,
        Client: client?.name || i.clientId,
        Category: i.category,
        AmountINR: i.amount,
        IssueDate: i.issueDate,
        DueDate: i.dueDate,
        Status: i.status,
        Reconciled: i.reconciled ? 'Yes' : 'No',
        Description: i.description,
      }
    })
    exportToCSV('c2h-financial-report.csv', rows)
    notify('Exported c2h-financial-report.csv')
  }

  return (
    <>
      <PageHeader
        title="Finance Dashboard"
        subtitle="Track placement commissions, managed staffing billing, invoices, candidate & vendor payouts, margins, and reconciliation."
        actions={
          <>
            <button type="button" className="adm-btn adm-btn-secondary" onClick={exportFinancialReport}>
              Export CSV Report
            </button>
            <button type="button" className="adm-btn adm-btn-primary" onClick={() => setInvOpen(true)}>
              + New Invoice
            </button>
          </>
        }
      />

      <div className="adm-grid-kpi">
        <StatCard label="Placement Commission" value={formatINRCompact(placementCommission)} tone="accent" />
        <StatCard label="Managed Staffing Billing" value={formatINRCompact(staffingBilling)} tone="accent" />
        <StatCard label="Outstanding Payments" value={formatINRCompact(outstandingPayments)} tone={outstandingPayments > 0 ? 'warning' : 'success'} />
        <StatCard label="Candidate Payments" value={formatINRCompact(candidatePaymentsTotal)} />
        <StatCard label="Vendor Commissions" value={formatINRCompact(vendorCommissions)} tone="warning" />
        <StatCard label="Gross Margin" value={formatINRCompact(grossMargin)} tone="success" hint="Total billed − candidate pay" />
        <StatCard label="Net Contribution" value={formatINRCompact(netContribution)} tone={netContribution >= 0 ? 'success' : 'danger'} hint="Gross margin − vendor payouts" />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'invoices', label: `Client Invoices (${data.invoices.length})` },
          { id: 'candidate-pay', label: `Candidate Payments (${data.candidatePayments.length})` },
          { id: 'vendor-pay', label: `Vendor Commissions (${data.vendors.length})` },
          { id: 'reconciliation', label: 'Payment Reconciliation' },
        ]}
      />

      {tab === 'invoices' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Invoice / Client</th>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Issue / Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.invoices.map((inv) => {
                  const client = data.clients.find((c) => c.id === inv.clientId)
                  return (
                    <tr key={inv.id}>
                      <td>
                        <div className="adm-cell-primary">{inv.id} · {client?.name || inv.clientId}</div>
                        <div className="adm-cell-sub">{inv.description}</div>
                      </td>
                      <td><Badge tone="info">{inv.category}</Badge></td>
                      <td className="adm-cell-primary">{formatINR(inv.amount)}</td>
                      <td>
                        <div>Due: {formatDate(inv.dueDate)}</div>
                        <div className="adm-cell-sub">Issued: {formatDate(inv.issueDate)}</div>
                      </td>
                      <td><Badge tone={statusTone(inv.status)}>{inv.status}</Badge></td>
                      <td>
                        {inv.status !== 'Paid' && (
                          <button type="button" className="adm-btn adm-btn-success adm-btn-sm" onClick={() => markInvoicePaid(inv)}>
                            Mark Paid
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
      )}

      {tab === 'candidate-pay' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Payment / Candidate</th>
                  <th>Month</th>
                  <th>Amount</th>
                  <th>Reference</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.candidatePayments.map((p) => {
                  const cand = data.candidates.find((c) => c.id === p.candidateId)
                  return (
                    <tr key={p.id}>
                      <td className="adm-cell-primary">{cand?.fullName || p.candidateId} ({p.id})</td>
                      <td>{p.month}</td>
                      <td>{formatINR(p.amount)}</td>
                      <td>{p.reference || '—'}</td>
                      <td><Badge tone={statusTone(p.status)}>{p.status}</Badge></td>
                      <td>
                        {p.status !== 'Paid' && (
                          <button type="button" className="adm-btn adm-btn-success adm-btn-sm" onClick={() => markCandidatePaid(p)}>
                            Release Payment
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
      )}

      {tab === 'vendor-pay' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Commission %</th>
                  <th>Payable Now</th>
                  <th>Paid Historically</th>
                </tr>
              </thead>
              <tbody>
                {data.vendors.map((v) => {
                  const hist = (v.payoutHistory || []).reduce((s, p) => s + (Number(p.amount) || 0), 0)
                  return (
                    <tr key={v.id}>
                      <td className="adm-cell-primary">{v.name}</td>
                      <td>{v.commissionPercent}%</td>
                      <td>{formatINR(v.payableAmount)}</td>
                      <td>{formatINR(hist)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reconciliation' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Amount</th>
                  <th>Payment Status</th>
                  <th>Reconciled</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="adm-cell-primary">{inv.id} — {inv.description}</td>
                    <td>{formatINR(inv.amount)}</td>
                    <td><Badge tone={statusTone(inv.status)}>{inv.status}</Badge></td>
                    <td>
                      <Badge tone={inv.reconciled ? 'success' : 'warning'}>
                        {inv.reconciled ? 'Reconciled' : 'Unreconciled'}
                      </Badge>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary adm-btn-sm"
                        onClick={() => toggleReconcile(inv)}
                      >
                        {inv.reconciled ? 'Undo' : 'Mark Reconciled'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {invOpen && (
        <Modal
          title="Create Client Invoice"
          onClose={() => setInvOpen(false)}
          footer={
            <>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setInvOpen(false)}>Cancel</button>
              <button type="submit" form="inv-form" className="adm-btn adm-btn-primary">Create Invoice</button>
            </>
          }
        >
          <form id="inv-form" className="adm-form-grid" onSubmit={createInvoice}>
            <div className="adm-form-field">
              <label className="adm-form-label">Client</label>
              <select className="adm-select" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
                {data.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Category</label>
              <select className="adm-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="Managed Staffing">Managed Staffing</option>
                <option value="Placement Commission">Placement Commission</option>
              </select>
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Amount (₹)</label>
              <input type="number" className="adm-input" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="adm-form-field">
              <label className="adm-form-label">Due Date</label>
              <input type="date" className="adm-input" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
            <div className="adm-form-field full">
              <label className="adm-form-label">Description</label>
              <input className="adm-input" required placeholder="Billing period / candidate details" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
