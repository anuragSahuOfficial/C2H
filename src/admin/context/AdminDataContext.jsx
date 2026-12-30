import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_CANDIDATE_PAYMENTS,
  INITIAL_CANDIDATES,
  INITIAL_CLIENTS,
  INITIAL_CONTRACTS,
  INITIAL_EMAIL_TEMPLATES,
  INITIAL_EVALUATION_TEMPLATES,
  INITIAL_INTERVIEWS,
  INITIAL_INVOICES,
  INITIAL_JOB_CATEGORIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PLACEMENTS,
  INITIAL_REQUIREMENTS,
  INITIAL_ROLES,
  INITIAL_SCREENINGS,
  INITIAL_SETTINGS,
  INITIAL_SKILLS_MASTER,
  INITIAL_SUBMISSIONS,
  INITIAL_USERS,
  INITIAL_VENDORS,
} from '../data/seedData'
import { isS3Configured, listResumesFromS3 } from '../../user/services/s3UploadService'
import { generateId } from '../utils/formatters'
import { normalizeRoleCategory, ROLE_LABELS } from '../utils/roleBuckets'
import { useOptionalAdminAuth } from './AuthContext'

export const ADMIN_DATA_STORAGE_KEY = 'c2h_admin_data_v1'

function createInitialState() {
  return {
    users: INITIAL_USERS,
    roles: INITIAL_ROLES,
    clients: INITIAL_CLIENTS,
    requirements: INITIAL_REQUIREMENTS,
    candidates: INITIAL_CANDIDATES,
    vendors: INITIAL_VENDORS,
    evaluationTemplates: INITIAL_EVALUATION_TEMPLATES,
    screenings: INITIAL_SCREENINGS,
    submissions: INITIAL_SUBMISSIONS,
    interviews: INITIAL_INTERVIEWS,
    placements: INITIAL_PLACEMENTS,
    contracts: INITIAL_CONTRACTS,
    invoices: INITIAL_INVOICES,
    candidatePayments: INITIAL_CANDIDATE_PAYMENTS,
    jobCategories: INITIAL_JOB_CATEGORIES,
    skillsMaster: INITIAL_SKILLS_MASTER,
    emailTemplates: INITIAL_EMAIL_TEMPLATES,
    settings: INITIAL_SETTINGS,
    auditLogs: INITIAL_AUDIT_LOGS,
    notifications: INITIAL_NOTIFICATIONS,
  }
}

const REMOVED_DUMMY_DEVELOPER_IDS = new Set([
  'CAN-301',
  'CAN-302',
  'CAN-304',
  'CAN-305',
  'CAN-307',
  'CAN-308',
])

function stripRemovedDummyDevelopers(state) {
  const filterByCand = (list = []) =>
    list.filter((item) => !REMOVED_DUMMY_DEVELOPER_IDS.has(item.candidateId))

  return {
    ...state,
    candidates: (state.candidates || []).filter(
      (c) => !REMOVED_DUMMY_DEVELOPER_IDS.has(c.id),
    ),
    screenings: filterByCand(state.screenings),
    submissions: filterByCand(state.submissions),
    interviews: filterByCand(state.interviews),
    placements: filterByCand(state.placements),
    contracts: filterByCand(state.contracts),
    candidatePayments: filterByCand(state.candidatePayments),
  }
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(ADMIN_DATA_STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw)
    return stripRemovedDummyDevelopers({ ...createInitialState(), ...parsed })
  } catch {
    return createInitialState()
  }
}

/**
 * Allows the public Resume Upload Portal to push newly uploaded candidates
 * straight into the Admin Portal's localStorage database (no backend required).
 */
// eslint-disable-next-line react-refresh/only-export-components
export function appendUploadedCandidateToStore(uploadResult) {
  try {
    const state = loadPersistedState()
    const roleCategory =
      normalizeRoleCategory(uploadResult.candidate.roleCategory) || 'developer'
    const roleLabel = ROLE_LABELS[roleCategory] || 'Developer'

    const newCandidate = {
      id: generateId('CAN'),
      fullName: uploadResult.candidate.fullName,
      email: uploadResult.candidate.email,
      phone: '',
      location: 'Not specified',
      experienceYears: 0,
      skills: [],
      expectedMonthlyRate: 0,
      availability: 'Immediate',
      noticePeriodDays: 0,
      roleCategory,
      currentRole: uploadResult.candidate.role || `${roleLabel} Applicant`,
      source: uploadResult.mode === 's3' ? 'Direct Portal (S3)' : 'Direct Portal (Demo)',
      vendorId: null,
      status: 'Awaiting Screening',
      resumeFileName: uploadResult.fileName,
      resumeS3Key: uploadResult.key,
      consent: {
        profileStorage: true,
        clientSharing: true,
        backgroundCheck: false,
        updatedAt: new Date().toISOString().split('T')[0],
      },
      notes: [
        {
          id: generateId('N'),
          author: 'System',
          text: `Applied for ${roleLabel} via public upload portal (${uploadResult.mode === 's3' ? 'stored in S3' : 'preview mode'}).`,
          date: new Date().toISOString().split('T')[0],
        },
      ],
      applicationHistory: [],
      createdAt: new Date().toISOString().split('T')[0],
    }

    const updated = {
      ...state,
      candidates: [newCandidate, ...state.candidates],
      notifications: [
        {
          id: generateId('NOT'),
          title: `New ${roleLabel} resume uploaded`,
          detail: `${newCandidate.fullName} applied for ${roleLabel} (${uploadResult.fileName}).`,
          read: false,
          time: 'Just now',
        },
        ...state.notifications,
      ],
      auditLogs: [
        {
          id: generateId('AUD'),
          timestamp: new Date().toISOString(),
          actor: 'Public Portal',
          action: 'Candidate Registered',
          details: `${newCandidate.fullName} (${newCandidate.email}) applied for ${roleLabel} — ${uploadResult.fileName}.`,
        },
        ...state.auditLogs,
      ],
    }

    localStorage.setItem(ADMIN_DATA_STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // Non-fatal in restricted storage environments
  }
}

const AdminDataContext = createContext(null)

export function AdminDataProvider({ children, actorName: actorNameOverride }) {
  const adminAuth = useOptionalAdminAuth()
  const [data, setData] = useState(() => loadPersistedState())
  const [toast, setToast] = useState(null)
  const [isSyncingS3, setIsSyncingS3] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_DATA_STORAGE_KEY, JSON.stringify(data))
    } catch {
      // Ignore storage quota issues
    }
  }, [data])

  const notify = useCallback((message, variant = 'success') => {
    const id = Date.now()
    setToast({ id, message, variant })
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev))
    }, 3200)
  }, [])

  const dismissToast = useCallback(() => setToast(null), [])

  const actorName = actorNameOverride || adminAuth?.user?.name || 'Admin'

  const withAudit = useCallback(
    (state, action, details, notificationTitle = null) => {
      const next = {
        ...state,
        auditLogs: [
          {
            id: generateId('AUD'),
            timestamp: new Date().toISOString(),
            actor: actorName,
            action,
            details,
          },
          ...state.auditLogs,
        ].slice(0, 100),
      }
      if (notificationTitle) {
        next.notifications = [
          {
            id: generateId('NOT'),
            title: notificationTitle,
            detail: details,
            read: false,
            time: 'Just now',
          },
          ...state.notifications,
        ].slice(0, 30)
      }
      return next
    },
    [actorName],
  )

  const updateCollection = useCallback((key, updater, action, details, toastMsg, notifTitle) => {
    setData((prev) => {
      const updated = { ...prev, [key]: updater(prev[key], prev) }
      return action ? withAudit(updated, action, details, notifTitle) : updated
    })
    if (toastMsg) notify(toastMsg)
  }, [withAudit, notify])

  // Generic helper to perform multi-slice atomic updates
  const mutateData = useCallback((updater, action, details, toastMsg, notifTitle) => {
    setData((prev) => {
      const updated = updater(prev)
      return action ? withAudit(updated, action, details, notifTitle) : updated
    })
    if (toastMsg) notify(toastMsg)
  }, [withAudit, notify])

  const markAllNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }))
  }, [])

  const resetDemoData = useCallback(() => {
    const fresh = createInitialState()
    setData(fresh)
    try {
      localStorage.setItem(ADMIN_DATA_STORAGE_KEY, JSON.stringify(fresh))
    } catch {
      // Ignore
    }
    notify('Demo data has been reset to defaults.', 'info')
  }, [notify])

  const reloadFromStorage = useCallback(() => {
    setData(loadPersistedState())
  }, [])

  const logAction = useCallback((action, details) => {
    setData((prev) => withAudit(prev, action, details))
  }, [withAudit])

  const syncResumesFromS3 = useCallback(
    async ({ silent = false } = {}) => {
      if (!isS3Configured) {
        if (!silent) {
          notify(
            'S3 is in preview mode. Set VITE_USE_REAL_S3=true and fill AWS values in .env to sync from S3.',
            'info',
          )
        }
        return { added: 0 }
      }

      setIsSyncingS3(true)
      try {
        const s3Items = await listResumesFromS3()
        let addedCount = 0

        setData((prev) => {
          const existingKeys = new Set(
            prev.candidates.map((c) => c.resumeS3Key).filter(Boolean),
          )
          const freshCandidates = []

          s3Items.forEach((item) => {
            if (existingKeys.has(item.key)) return
            existingKeys.add(item.key)
            const roleCategory = normalizeRoleCategory(item.roleCategory) || 'developer'
            const roleLabel = ROLE_LABELS[roleCategory] || 'Developer'

            freshCandidates.push({
              id: generateId('CAN'),
              fullName: item.fullName,
              email: item.email || 'Not provided',
              phone: '',
              location: 'Not specified',
              experienceYears: 0,
              skills: [],
              expectedMonthlyRate: 0,
              availability: 'Immediate',
              noticePeriodDays: 0,
              roleCategory,
              currentRole: item.role || `${roleLabel} Applicant`,
              source: 'Direct Portal (S3)',
              vendorId: null,
              status: 'Awaiting Screening',
              resumeFileName: item.fileName,
              resumeS3Key: item.key,
              consent: {
                profileStorage: true,
                clientSharing: true,
                backgroundCheck: false,
                updatedAt: new Date(item.uploadedAt).toISOString().split('T')[0],
              },
              notes: [
                {
                  id: generateId('N'),
                  author: 'S3 Sync',
                  text: `Synced from S3 (${item.key}) under ${roleLabel}.`,
                  date: new Date().toISOString().split('T')[0],
                },
              ],
              applicationHistory: [],
              createdAt: new Date(item.uploadedAt).toISOString().split('T')[0],
            })
          })

          addedCount = freshCandidates.length
          if (addedCount === 0) return prev

          const nextState = {
            ...prev,
            candidates: [...freshCandidates, ...prev.candidates],
          }
          return withAudit(
            nextState,
            'S3 Resumes Synced',
            `Imported ${addedCount} new resume(s) from Amazon S3.`,
            `${addedCount} new S3 resume(s) imported`,
          )
        })

        if (!silent) {
          notify(
            addedCount > 0
              ? `Synced ${addedCount} new resume(s) from Amazon S3.`
              : 'All S3 resumes are already up to date.',
            addedCount > 0 ? 'success' : 'info',
          )
        }
        return { added: addedCount }
      } catch (err) {
        if (!silent) {
          notify(
            err instanceof Error ? err.message : 'Failed to sync resumes from S3.',
            'error',
          )
        }
        return { added: 0, error: err }
      } finally {
        setIsSyncingS3(false)
      }
    },
    [notify, withAudit],
  )

  const value = useMemo(
    () => ({
      data,
      toast,
      isSyncingS3,
      notify,
      dismissToast,
      updateCollection,
      mutateData,
      markAllNotificationsRead,
      resetDemoData,
      reloadFromStorage,
      syncResumesFromS3,
      logAction,
    }),
    [
      data,
      toast,
      isSyncingS3,
      notify,
      dismissToast,
      updateCollection,
      mutateData,
      markAllNotificationsRead,
      resetDemoData,
      reloadFromStorage,
      syncResumesFromS3,
      logAction,
    ],
  )

  return (
    <AdminDataContext.Provider value={value}>
      {children}
    </AdminDataContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAdminData() {
  const ctx = useContext(AdminDataContext)
  if (!ctx) {
    throw new Error('useAdminData must be used inside AdminDataProvider')
  }
  return ctx
}
