import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Home } from '@/pages/Home'
import { Interview } from '@/pages/Interview'

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50">
          <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
            <div className="text-xl font-semibold"><Link to="/">SpashtAI</Link></div>
            <nav className="flex items-center gap-4 text-sm">
              <Link className="hover:underline" to="/interview">Interview</Link>
              <Link className="hover:underline" to="/pitch">Pitch</Link>
              <Link className="hover:underline" to="/fluency">Fluency</Link>
              <Link className="hover:underline" to="/settings">Settings</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/interview" element={<Interview />} />
            <Route path="/pitch" element={<div>Pitch</div>} />
            <Route path="/fluency" element={<div>Fluency</div>} />
            <Route path="/settings" element={<div>Settings</div>} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
