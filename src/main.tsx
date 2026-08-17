import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionGlobalConfig } from 'framer-motion'
import App from './App'
import { Router } from './router'
import './index.css'

/**
 * Testing aid, not a product setting: `?motion=off` makes every animation land
 * on its final frame immediately. Useful for screenshot diffing and for checking
 * layout in a headless or backgrounded tab, where the frame loop does not run.
 * Eric's actual reduced-motion behaviour is driven by prefers-reduced-motion.
 */
if (new URLSearchParams(window.location.search).get('motion') === 'off') {
  MotionGlobalConfig.skipAnimations = true
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>,
)
