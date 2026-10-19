import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { AuthProvider, useAuth } from './auth'
import { Sidebar } from './components/Sidebar'
import { Dashboard } from './pages/Dashboard'
import { Integrations } from './pages/Integrations'
import { Login } from './pages/Login'
import { Organization } from './pages/Organization'
import { ResourcePage } from './pages/ResourcePage'
import { pages } from './resources/registry'
import { ToastProvider } from './components/ui'
import { FinanceDetail } from './pages/finance/FinanceDetail'
import { FinanceForm } from './pages/finance/FinanceForm'
import { KINDS } from './finance/kinds'

function NoAccess() {
  return (
    <main className="main">
      <div className="card list-state" style={{ marginTop: 40 }}>
        <Compass size={28} />
        <p><b>Página não encontrada ou sem permissão.</b></p>
        <Link className="link" to="/dashboard">Voltar ao dashboard</Link>
      </div>
    </main>
  )
}

function AppRoutes() {
  const location = useLocation()
  const { can } = useAuth()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        className="route"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      >
        <Routes location={location}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          {pages.map((p) => (
            <Route key={p.path} path={p.path} element={can(p.perm) ? <ResourcePage config={p} /> : <NoAccess />} />
          ))}
          {(['receivable', 'payable'] as const).flatMap((k) => {
            const c = KINDS[k]
            const view = c.managePerm.replace('.manage', '.view')
            return [
              <Route key={`${k}-new`} path={`${c.basePath}/nova`} element={can(c.managePerm) ? <FinanceForm key={`${k}-new`} kind={k} /> : <NoAccess />} />,
              <Route key={`${k}-edit`} path={`${c.basePath}/:id/editar`} element={can(c.managePerm) ? <FinanceForm kind={k} /> : <NoAccess />} />,
              <Route key={`${k}-detail`} path={`${c.basePath}/:id`} element={can(view) ? <FinanceDetail kind={k} /> : <NoAccess />} />,
            ]
          })}
          <Route path="/integracoes" element={can('integrations.view') ? <Integrations /> : <NoAccess />} />
          <Route path="/organizacao" element={can('organization.view') ? <Organization /> : <NoAccess />} />
          <Route path="*" element={<NoAccess />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

function Screens() {
  const { status } = useAuth()
  return (
    <AnimatePresence mode="wait">
      {status === 'loading' && (
        <motion.div key="boot" className="boot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.span
            className="sidebar__logo"
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            S
          </motion.span>
        </motion.div>
      )}
      {status === 'anonymous' && (
        <motion.div key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Login />
        </motion.div>
      )}
      {status === 'authenticated' && (
        <motion.div key="app" className="shell" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Sidebar />
          <AppRoutes />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <Screens />
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  )
}

export default App
