import { useEffect, useState } from 'react'
import { api } from './lib/api'
import AuthScreen from './components/AuthScreen'
import Workspace from './components/Workspace'
import { DialogProvider, Spinner } from './components/ui'

export default function App() {
  const [user, setUser] = useState(undefined)
  useEffect(() => {
    api.getUser().then(setUser)
    return api.onAuth(setUser)
  }, [])

  if (user === undefined) return <div className="h-full grid place-items-center text-muted"><Spinner className="size-6" /></div>
  return (
    <DialogProvider>
      {user ? <Workspace key={user.id} user={user} /> : <AuthScreen />}
    </DialogProvider>
  )
}
