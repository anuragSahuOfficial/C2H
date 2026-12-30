import { useEffect, useState } from 'react'
import '../../admin/components/Admin.css'
import { Toast } from '../../admin/components/AdminUI'
import {
  ADMIN_DATA_STORAGE_KEY,
  AdminDataProvider,
  useAdminData,
} from '../../admin/context/AdminDataContext'
import '../components/Organisation.css'
import { OrganisationLayout } from '../components/OrganisationLayout'
import { OrgAuthProvider, useOrgAuth } from '../context/OrgAuthContext'
import { OrgCandidatesModule } from './modules/OrgCandidatesModule'
import { OrgDashboardModule } from './modules/OrgDashboardModule'
import { OrgEngagementsModule } from './modules/OrgEngagementsModule'
import { OrgFeedbackModule } from './modules/OrgFeedbackModule'
import { OrgInterviewsModule } from './modules/OrgInterviewsModule'
import { OrgProfileModule } from './modules/OrgProfileModule'
import { OrgRequirementsModule } from './modules/OrgRequirementsModule'
import { OrganisationLoginPage } from './OrganisationLoginPage'

function OrganisationShell({ onSwitchPortal }) {
  const { isAuthenticated } = useOrgAuth()
  const { toast, dismissToast, reloadFromStorage } = useAdminData()
  const [activeModule, setActiveModule] = useState('dashboard')

  useEffect(() => {
    reloadFromStorage()
  }, [reloadFromStorage])

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === ADMIN_DATA_STORAGE_KEY) {
        reloadFromStorage()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [reloadFromStorage])

  if (!isAuthenticated) {
    return <OrganisationLoginPage onSwitchPortal={onSwitchPortal} />
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <OrgDashboardModule onNavigate={setActiveModule} />
      case 'requirements':
        return <OrgRequirementsModule onNavigate={setActiveModule} />
      case 'candidates':
        return <OrgCandidatesModule onNavigate={setActiveModule} />
      case 'interviews':
        return <OrgInterviewsModule onNavigate={setActiveModule} />
      case 'feedback':
        return <OrgFeedbackModule onNavigate={setActiveModule} />
      case 'engagements':
        return <OrgEngagementsModule />
      case 'profile':
        return <OrgProfileModule />
      default:
        return <OrgDashboardModule onNavigate={setActiveModule} />
    }
  }

  return (
    <>
      <OrganisationLayout
        activeModule={activeModule}
        onNavigate={setActiveModule}
        onSwitchPortal={onSwitchPortal}
      >
        {renderModule()}
      </OrganisationLayout>
      <Toast toast={toast} onDismiss={dismissToast} />
    </>
  )
}

function OrganisationPortalInner({ onSwitchPortal }) {
  const { user } = useOrgAuth()
  const actorLabel = user ? `${user.name} (${user.clientName})` : 'Organisation'
  return (
    <AdminDataProvider actorName={actorLabel}>
      <OrganisationShell onSwitchPortal={onSwitchPortal} />
    </AdminDataProvider>
  )
}

export function OrganisationPortal({ onSwitchPortal }) {
  return (
    <OrgAuthProvider>
      <OrganisationPortalInner onSwitchPortal={onSwitchPortal} />
    </OrgAuthProvider>
  )
}
