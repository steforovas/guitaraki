import { useState } from 'react'
import { AppShell, type Mode } from './components/AppShell'
import { PracticeView } from './components/practice/PracticeView'
import { TheoryView } from './components/theory/TheoryView'
import { ToolsView } from './components/tools/ToolsView'

function App() {
  const [mode, setMode] = useState<Mode>('practice')

  return (
    <AppShell mode={mode} onModeChange={setMode}>
      <div key={mode} className="animate-fade-in">
        {mode === 'theory' ? <TheoryView /> : mode === 'tools' ? <ToolsView /> : <PracticeView />}
      </div>
    </AppShell>
  )
}

export default App
