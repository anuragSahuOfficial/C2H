import { useEffect, useState } from 'react'
import { AdminPortal } from './admin/pages/AdminPortal'
import { OrganisationPortal } from './organisation/pages/OrganisationPortal'
import { ResumeUploadPage } from './user/pages/ResumeUploadPage'

function getRouteFromHash() {
  const hash = window.location.hash.toLowerCase()
  if (hash.startsWith('#/admin')) return 'admin'
  if (hash.startsWith('#/organisation') || hash.startsWith('#/org') || hash.startsWith('#/client')) {
    return 'organisation'
  }
  return 'upload'
}

function getHashForRoute(route) {
  if (route === 'admin') return '#/admin'
  if (route === 'organisation') return '#/organisation'
  return '#/'
}

function App() {
  const [route, setRoute] = useState(getRouteFromHash)

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = (nextRoute) => {
    window.location.hash = getHashForRoute(nextRoute)
    setRoute(nextRoute)
  }

  if (route === 'admin') {
    return (
      <AdminPortal
        onBackToUpload={() => navigate('upload')}
        onSwitchPortal={navigate}
      />
    )
  }

  if (route === 'organisation') {
    return (
      <OrganisationPortal
        onSwitchPortal={navigate}
      />
    )
  }

  return (
    <ResumeUploadPage
      onOpenAdmin={() => navigate('admin')}
      onSwitchPortal={navigate}
    />
  )
}

export default App
