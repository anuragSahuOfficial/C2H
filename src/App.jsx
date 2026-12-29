import { useEffect, useState } from 'react'
import { AdminPortal } from './admin/pages/AdminPortal'
import { ResumeUploadPage } from './user/pages/ResumeUploadPage'

function getRouteFromHash() {
  return window.location.hash.startsWith('#/admin') ? 'admin' : 'upload'
}

function App() {
  const [route, setRoute] = useState(getRouteFromHash)

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = (nextRoute) => {
    window.location.hash = nextRoute === 'admin' ? '#/admin' : '#/'
    setRoute(nextRoute)
  }

  if (route === 'admin') {
    return <AdminPortal onBackToUpload={() => navigate('upload')} />
  }

  return <ResumeUploadPage onOpenAdmin={() => navigate('admin')} />
}

export default App
