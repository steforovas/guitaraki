import { Navigate, Route, Routes, useLocation, useParams } from 'react-router'
import { AppShell, type Mode } from './components/AppShell'
import { AuthCallbackView } from './components/auth/AuthCallbackView'
import { AuthView } from './components/auth/AuthView'
import { CreateBackingView } from './components/practice/create/CreateBackingView'
import { PracticeView } from './components/practice/PracticeView'
import { TheoryView } from './components/theory/TheoryView'
import { ToolsView } from './components/tools/ToolsView'

function modeFromPath(pathname: string): Mode {
  if (pathname.startsWith('/login') || pathname.startsWith('/register') || pathname.startsWith('/auth/callback')) {
    return null
  }
  if (pathname === '/' || pathname.startsWith('/theory')) return 'theory'
  if (pathname.startsWith('/tools')) return 'tools'
  return 'practice'
}

function RedirectCreateProject() {
  const { projectId } = useParams()
  if (!projectId) return <Navigate to="/practice" replace />
  return <Navigate to={`/projects/${projectId}`} replace />
}

function App() {
  const { pathname } = useLocation()
  const mode = modeFromPath(pathname)

  return (
    <AppShell mode={mode}>
      <div key={mode ?? pathname} className="animate-fade-in">
        <Routes>
          <Route path="/" element={<Navigate to="/theory" replace />} />
          <Route path="/theory" element={<TheoryView />} />
          <Route path="/theory/:subjectId" element={<TheoryView />} />
          <Route path="/theory/:subjectId/:topicId" element={<TheoryView />} />
          <Route path="/practice" element={<PracticeView />} />
          <Route path="/projects/create" element={<CreateBackingView />} />
          <Route path="/projects/:id" element={<CreateBackingView />} />
          <Route path="/practice/create" element={<Navigate to="/projects/create" replace />} />
          <Route path="/practice/create/:projectId" element={<RedirectCreateProject />} />
          <Route path="/tools" element={<ToolsView />} />
          <Route path="/login" element={<AuthView mode="login" />} />
          <Route path="/register" element={<AuthView mode="register" />} />
          <Route path="/auth/callback" element={<AuthCallbackView />} />
          <Route path="*" element={<Navigate to="/theory" replace />} />
        </Routes>
      </div>
    </AppShell>
  )
}

export default App
