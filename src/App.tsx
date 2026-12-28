import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AppShell, type Mode } from './components/AppShell'
import { CreateBackingView } from './components/practice/CreateBackingView'
import { PracticeView } from './components/practice/PracticeView'
import { TheoryView } from './components/theory/TheoryView'
import { ToolsView } from './components/tools/ToolsView'

function modeFromPath(pathname: string): Mode {
  if (pathname === '/' || pathname.startsWith('/theory')) return 'theory'
  if (pathname.startsWith('/tools')) return 'tools'
  return 'practice'
}

function App() {
  const { pathname } = useLocation()
  const mode = modeFromPath(pathname)

  return (
    <AppShell mode={mode}>
      <div key={mode} className="animate-fade-in">
        <Routes>
          <Route path="/" element={<Navigate to="/theory" replace />} />
          <Route path="/theory" element={<TheoryView />} />
          <Route path="/theory/:subjectId" element={<TheoryView />} />
          <Route path="/theory/:subjectId/:topicId" element={<TheoryView />} />
          <Route path="/practice" element={<PracticeView />} />
          <Route path="/practice/create" element={<CreateBackingView />} />
          <Route path="/tools" element={<ToolsView />} />
          <Route path="*" element={<Navigate to="/theory" replace />} />
        </Routes>
      </div>
    </AppShell>
  )
}

export default App
