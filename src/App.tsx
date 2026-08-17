import { useEffect } from 'react'
import { EricFlow } from './routes/EricFlow'
import { SupportView } from './routes/SupportView'
import { SessionProvider } from './state/SessionContext'
import { useNavigate, useRouter } from './router'

/**
 * Two routes, one session.
 *
 * The support view lives at /support and is only ever reached by client-side
 * navigation, because the session is in memory — no backend, no database, no
 * localStorage. That is also what keeps it out of Eric's way: there is no
 * reviewer chrome anywhere in his flow to click.
 *
 * The support person gets in two ways, both aimed at an adult and neither
 * visible on Eric's map: the link at the bottom of the setup screen, and
 * Ctrl/Cmd + Shift + S.
 */
function SupportShortcut() {
  const navigate = useNavigate()
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 's') {
        event.preventDefault()
        navigate('/support')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])
  return null
}

export default function App() {
  const { path } = useRouter()
  return (
    <SessionProvider>
      <SupportShortcut />
      {path === '/support' ? <SupportView /> : <EricFlow />}
    </SessionProvider>
  )
}
