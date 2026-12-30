import { useEffect, useState } from 'react'
import { isS3Configured } from '../../user/services/s3UploadService'
import { AdminLayout } from '../components/AdminLayout'
import { Toast } from '../components/AdminUI'
import '../components/Admin.css'
import { AdminDataProvider, useAdminData } from '../context/AdminDataContext'
import { AuthProvider, useAdminAuth } from '../context/AuthContext'
import { AdminLoginPage } from './AdminLoginPage'
import { CandidatesModule } from './modules/CandidatesModule'
import { ClientsModule } from './modules/ClientsModule'
import { ContractsModule } from './modules/ContractsModule'
import { DashboardModule } from './modules/DashboardModule'
import { FinanceModule } from './modules/FinanceModule'
import { InterviewsModule } from './modules/InterviewsModule'
import { MatchingModule } from './modules/MatchingModule'
import { PlacementsModule } from './modules/PlacementsModule'
import { RequirementsModule } from './modules/RequirementsModule'
import { ScreeningModule } from './modules/ScreeningModule'
import { SettingsModule } from './modules/SettingsModule'
import { SubmissionsModule } from './modules/SubmissionsModule'
import { VendorsModule } from './modules/VendorsModule'

function AdminShell({ onBackToUpload, onSwitchPortal }) {
  const { isAuthenticated } = useAdminAuth()
  const { toast, dismissToast, reloadFromStorage, syncResumesFromS3 } = useAdminData()
  const [activeModule, setActiveModule] = useState('dashboard')
  const [matchingReqId, setMatchingReqId] = useState('')
  const [candidateRoleFilter, setCandidateRoleFilter] = useState('All')
  const [candidateCategoryFilter, setCandidateCategoryFilter] = useState('All')

  useEffect(() => {
    // Sync any newly uploaded resumes from localStorage when entering Admin
    reloadFromStorage()
  }, [reloadFromStorage])

  useEffect(() => {
    // Automatically pull resumes uploaded to S3 when an admin signs in
    if (isAuthenticated && isS3Configured) {
      syncResumesFromS3({ silent: true })
    }
  }, [isAuthenticated, syncResumesFromS3])

  if (!isAuthenticated) {
    return (
      <AdminLoginPage
        onBackToUpload={onBackToUpload}
        onSwitchPortal={onSwitchPortal}
      />
    )
  }

  const handleNavigate = (moduleId, param = '') => {
    if (moduleId === 'matching' && param) {
      setMatchingReqId(param)
    }
    if (moduleId === 'candidates') {
      if (param && typeof param === 'object') {
        setCandidateRoleFilter(param.role || 'All')
        setCandidateCategoryFilter(param.category || 'All')
      } else {
        setCandidateRoleFilter(param || 'All')
        setCandidateCategoryFilter('All')
      }
    }
    setActiveModule(moduleId)
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardModule onNavigate={handleNavigate} />
      case 'clients':
        return <ClientsModule />
      case 'requirements':
        return <RequirementsModule onNavigate={handleNavigate} />
      case 'candidates':
        return (
          <CandidatesModule
            key={`${candidateRoleFilter}-${candidateCategoryFilter}`}
            initialRoleFilter={candidateRoleFilter}
            initialCategoryFilter={candidateCategoryFilter}
          />
        )
      case 'screening':
        return <ScreeningModule />
      case 'matching':
        return <MatchingModule initialReqId={matchingReqId} />
      case 'submissions':
        return <SubmissionsModule />
      case 'interviews':
        return <InterviewsModule />
      case 'placements':
        return <PlacementsModule />
      case 'contracts':
        return <ContractsModule />
      case 'finance':
        return <FinanceModule />
      case 'vendors':
        return <VendorsModule />
      case 'settings':
        return <SettingsModule />
      default:
        return <DashboardModule onNavigate={handleNavigate} />
    }
  }

  return (
    <>
      <AdminLayout
        activeModule={activeModule}
        onNavigate={handleNavigate}
        onOpenPublicPortal={onBackToUpload}
        onSwitchPortal={onSwitchPortal}
      >
        {renderModule()}
      </AdminLayout>
      <Toast toast={toast} onDismiss={dismissToast} />
    </>
  )
}

export function AdminPortal({ onBackToUpload, onSwitchPortal }) {
  return (
    <AuthProvider>
      <AdminDataProvider>
        <AdminShell
          onBackToUpload={onBackToUpload}
          onSwitchPortal={onSwitchPortal}
        />
      </AdminDataProvider>
    </AuthProvider>
  )
}
