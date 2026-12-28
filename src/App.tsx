import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AppShell, type Mode } from './components/AppShell'
import { AuthCallbackView } from './components/auth/AuthCallbackView'
import { AuthView } from './components/auth/AuthView'
import { CreateBackingView } from './components/practice/CreateBackingView'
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
          <Route path="/practice/create" element={<CreateBackingView />} />
          <Route path="/practice/create/:projectId" element={<CreateBackingView />} />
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
