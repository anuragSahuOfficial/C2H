import { useState } from 'react'
import { Badge, PageHeader, Tabs, statusTone } from '../../../admin/components/AdminUI'
import { useAdminData } from '../../../admin/context/AdminDataContext'
import { daysUntil, formatDate, formatINR, generateId } from '../../../admin/utils/formatters'
import { useOrgAuth } from '../../context/OrgAuthContext'

export function OrgEngagementsModule() {
  const { user } = useOrgAuth()
  const { data, mutateData } = useAdminData()
  const [tab, setTab] = useState('placements')

  const orgClient = data.clients.find((c) => c.id === user?.clientId)
  const myPlacements = data.placements.filter((p) => p.clientId === user?.clientId)
  const myContracts = data.contracts.filter((c) => c.clientId === user?.clientId)
  const myInvoices = data.invoices.filter((inv) => inv.clientId === user?.clientId)

  const confirmEngagement = (plc) => {
    const cand = data.candidates.find((c) => c.id === plc.candidateId)
    const req = data.requirements.find((r) => r.id === plc.requirementId)

    mutateData(
      (prev) => {
        const nextPlacements = prev.placements.map((p) =>
          p.id === plc.id
            ? {
                ...p,
                clientConfirmed: true,
                onboardingStatus: p.joiningConfirmed ? 'Active' : 'Client Confirmed',
                placementStatus: p.joiningConfirmed ? 'Active' : 'Confirmed',
              }
            : p,
        )

        const hasContract = prev.contracts.some(
          (c) =>
            c.candidateId === plc.candidateId &&
            c.clientId === plc.clientId &&
            c.requirementId === plc.requirementId,
        )

        const nextContracts = hasContract
          ? prev.contracts
          : [
              {
                id: generateId('CON'),
                candidateId: plc.candidateId,
                clientId: plc.clientId,
                requirementId: plc.requirementId,
                contractType: plc.commercialModel || req?.commercialModel || 'C2H',
                startDate: plc.startDate || new Date().toISOString().split('T')[0],
                endDate: new Date(
                  new Date(plc.startDate || Date.now()).getTime() + 180 * 86400000,
                )
                  .toISOString()
                  .split('T')[0],
                documentName: `${(orgClient?.name || 'client').toLowerCase().replace(/\s+/g, '-')}-c2h-sow.pdf`,
                billingTerms: `${orgClient?.billingCycle || 'Net 30'} · Monthly Timesheet`,
                candidateCompensation: plc.offeredRate || 0,
                clientBillingRate: plc.billingRate || 0,
                status: 'Active',
                rateHistory: [],
              },
              ...prev.contracts,
            ]

        const nextCandidates = prev.candidates.map((c) =>
          c.id === plc.candidateId ? { ...c, status: 'Placed' } : c,
        )

        return {
          ...prev,
          placements: nextPlacements,
          contracts: nextContracts,
          candidates: nextCandidates,
        }
      },
      'Engagement Confirmed (C2H)',
      `${orgClient?.name || user?.clientName} confirmed C2H engagement ${plc.id} for ${cand?.fullName || plc.candidateId}.`,
      'C2H engagement confirmed! TalentBridge & candidate onboarding updated.',
      `C2H engagement confirmed: ${cand?.fullName || plc.candidateId}`,
    )
  }

  return (
    <>
      <PageHeader
        title="Step 12 — Confirm Engagement (C2H)"
        subtitle="Approve and confirm selected C2H engagements, view active contracts, and review organisation invoices."
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'placements', label: `Engagements (${myPlacements.length})` },
          { id: 'contracts', label: `Contracts (${myContracts.length})` },
          { id: 'invoices', label: `Invoices (${myInvoices.length})` },
        ]}
      />

      {tab === 'placements' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Requirement & Model</th>
                  <th>Start Date</th>
                  <th>Confirmations</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {myPlacements.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="adm-empty">
                        No engagements pending confirmation yet. Select a candidate in Step 11 to create one.
                      </div>
                    </td>
                  </tr>
                ) : (
                  myPlacements.map((plc) => {
                    const cand = data.candidates.find((c) => c.id === plc.candidateId)
                    const req = data.requirements.find((r) => r.id === plc.requirementId)
                    return (
                      <tr key={plc.id}>
                        <td>
                          <div className="adm-cell-primary">{cand?.fullName || plc.candidateId}</div>
                          <div className="adm-cell-sub">{plc.id}</div>
                        </td>
                        <td>
                          <div>{req?.title || plc.requirementId}</div>
                          <Badge tone="purple">{plc.commercialModel}</Badge>
                        </td>
                        <td>{formatDate(plc.startDate)}</td>
                        <td>
                          <div className="adm-chip-row">
                            <Badge tone={plc.clientConfirmed ? 'success' : 'warning'}>
                              Client: {plc.clientConfirmed ? 'Confirmed' : 'Pending'}
                            </Badge>
                            <Badge tone={plc.joiningConfirmed ? 'success' : 'neutral'}>
                              Candidate: {plc.joiningConfirmed ? 'Joined' : 'Awaiting Join'}
                            </Badge>
                          </div>
                        </td>
                        <td>
                          <Badge tone={statusTone(plc.placementStatus)}>{plc.placementStatus}</Badge>
                        </td>
                        <td>
                          {plc.clientConfirmed ? (
                            <Badge tone="success">Engagement Confirmed</Badge>
                          ) : (
                            <button
                              type="button"
                              className="adm-btn org-btn-primary adm-btn-sm"
                              onClick={() => confirmEngagement(plc)}
                            >
                              Confirm Engagement (C2H)
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'contracts' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Contract / Candidate</th>
                  <th>Type & Terms</th>
                  <th>Duration</th>
                  <th>Billing Rate</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myContracts.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="adm-empty">No active contracts for your organisation yet.</div>
                    </td>
                  </tr>
                ) : (
                  myContracts.map((con) => {
                    const cand = data.candidates.find((c) => c.id === con.candidateId)
                    const dLeft = daysUntil(con.endDate)
                    return (
                      <tr key={con.id}>
                        <td>
                          <div className="adm-cell-primary">{cand?.fullName || con.candidateId}</div>
                          <div className="adm-cell-sub">{con.id} · {con.documentName}</div>
                        </td>
                        <td>
                          <Badge tone="purple">{con.contractType}</Badge>
                          <div className="adm-cell-sub" style={{ marginTop: 3 }}>{con.billingTerms}</div>
                        </td>
                        <td>
                          <div>{formatDate(con.startDate)} → {formatDate(con.endDate)}</div>
                          {dLeft !== null && dLeft <= 30 && con.status === 'Active' && (
                            <div className="adm-cell-sub" style={{ color: 'var(--error-icon)' }}>
                              Expires in {dLeft} days
                            </div>
                          )}
                        </td>
                        <td className="adm-cell-primary">{formatINR(con.clientBillingRate)}/mo</td>
                        <td>
                          <Badge tone={statusTone(con.status)}>{con.status}</Badge>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'invoices' && (
        <div className="adm-card adm-card-flush">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Description</th>
                  <th>Issue / Due Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="adm-empty">No invoices issued yet.</div>
                    </td>
                  </tr>
                ) : (
                  myInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td>
                        <div className="adm-cell-primary">{inv.id}</div>
                        <div className="adm-cell-sub">{inv.category}</div>
                      </td>
                      <td>{inv.description}</td>
                      <td>
                        <div>Issued: {formatDate(inv.issueDate)}</div>
                        <div className="adm-cell-sub">Due: {formatDate(inv.dueDate)}</div>
                      </td>
                      <td className="adm-cell-primary">{formatINR(inv.amount)}</td>
                      <td>
                        <Badge tone={statusTone(inv.status)}>{inv.status}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
