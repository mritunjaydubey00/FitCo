import './App.css'
import RegisterGym from './pages/registerGym.jsx'
import TermsComingSoon from './pages/TermsComingSoon.jsx'
import GymDashboard from './pages/GymDashboard.jsx'

function App() {
  if (window.location.pathname === '/terms') {
    return <TermsComingSoon />
  }

  if (window.location.pathname === '/dashboard' || window.location.pathname === '/gym/dashboard') {
    return <GymDashboard />
  }

  return (
    <div className="app-shell">
      <RegisterGym />
    </div>
  )
}

export default App
