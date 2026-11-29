import { Dumbbell, History, Home, User } from 'lucide-react'
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { RestTimer } from './components/RestTimer'
import { formatClock } from './lib/format'
import { useNow } from './lib/hooks'
import ExerciseDetail from './pages/ExerciseDetail'
import Exercises from './pages/Exercises'
import HistoryPage from './pages/History'
import HomePage from './pages/Home'
import Profile from './pages/Profile'
import RoutineEditor from './pages/RoutineEditor'
import WorkoutDetail from './pages/WorkoutDetail'
import WorkoutEditor from './pages/WorkoutEditor'
import BodyPage from './pages/Body'
import WorkoutPage from './pages/Workout'
import { applyTheme, useSettings } from './store/settings'
import { useWorkout } from './store/workout'
import { useEffect } from 'react'

const tabs = [
  { to: '/', label: 'Accueil', icon: Home },
  { to: '/history', label: 'Historique', icon: History },
  { to: '/exercises', label: 'Exercices', icon: Dumbbell },
  { to: '/profile', label: 'Profil', icon: User },
]

function ActiveBanner() {
  const active = useWorkout((s) => s.active)
  const nav = useNavigate()
  const now = useNow()
  if (!active) return null
  return (
    <button onClick={() => nav('/workout')} className="w-full bg-accent text-on-accent flex items-center justify-between px-4 py-2 text-sm">
      <span className="font-medium truncate">{active.name}</span>
      <span className="tabular-nums">{formatClock((now - active.startedAt) / 1000)} · Reprendre</span>
    </button>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const theme = useSettings((s) => s.theme)
  // Changer d'unité re-rend toutes les pages (les formats lisent l'unité courante).
  const unitKey = useSettings((s) => `${s.weightUnit}-${s.distanceUnit}-${s.lengthUnit}`)
  useEffect(() => {
    applyTheme(theme)
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = () => applyTheme(theme)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [theme])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const inWorkout = pathname === '/workout'
  const showNav = !inWorkout && !pathname.startsWith('/routines') && !pathname.endsWith('/edit')

  return (
    <div className="min-h-full flex flex-col">
      <main className={`flex-1 ${showNav ? 'pb-24' : 'pb-28'}`}>
        <Routes key={unitKey}>
          <Route path="/" element={<HomePage />} />
          <Route path="/workout" element={<WorkoutPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<WorkoutDetail />} />
          <Route path="/history/:id/edit" element={<WorkoutEditor />} />
          <Route path="/body" element={<BodyPage />} />
          <Route path="/exercises" element={<Exercises />} />
          <Route path="/exercises/:id" element={<ExerciseDetail />} />
          <Route path="/routines/new" element={<RoutineEditor />} />
          <Route path="/routines/:id" element={<RoutineEditor />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>

      {inWorkout && <RestTimer />}

      {showNav && (
        <nav className="fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur border-t border-line pb-safe">
          <ActiveBanner />
          <div className="max-w-2xl mx-auto grid grid-cols-4">
            {tabs.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to} to={to} end={to === '/'}
                className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${isActive ? 'text-accent' : 'text-muted'}`}
              >
                <Icon size={22} />
                {label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
